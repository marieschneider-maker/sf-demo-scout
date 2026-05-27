public with sharing class AntechEnterprise360Ctrl {

    @AuraEnabled(cacheable=true)
    public static Enterprise360Data getData(Id accountId) {
        Enterprise360Data result = new Enterprise360Data();

        // Child accounts with order aggregates
        List<Account> children = [
            SELECT Id, Name,
                   Antech_Reset_SOLL__c, Antech_Reset_IST_YTD__c, Antech_Reset_IST_Ratio__c
            FROM Account
            WHERE ParentId = :accountId
            ORDER BY Name
        ];

        // Aggregate orders per child: total units, total revenue (current year)
        Integer thisYear = Date.today().year();
        Date yearStart = Date.newInstance(thisYear, 1, 1);
        Date yearEnd   = Date.newInstance(thisYear, 12, 31);

        Set<Id> childIds = new Set<Id>();
        for (Account a : children) childIds.add(a.Id);

        // Order line items aggregate per account
        Map<Id, Decimal> accountUnits   = new Map<Id, Decimal>();
        Map<Id, Decimal> accountRevenue = new Map<Id, Decimal>();

        for (AggregateResult ar : [
            SELECT Order.AccountId accId,
                   SUM(Quantity) totalQty,
                   SUM(TotalPrice) totalRev
            FROM OrderItem
            WHERE Order.AccountId IN :childIds
            AND Order.Status = 'Activated'
            AND Order.EffectiveDate >= :yearStart
            AND Order.EffectiveDate <= :yearEnd
            GROUP BY Order.AccountId
        ]) {
            Id accId = (Id) ar.get('accId');
            accountUnits.put(accId, (Decimal) ar.get('totalQty'));
            accountRevenue.put(accId, (Decimal) ar.get('totalRev'));
        }

        // Return cases per child
        Map<Id, Integer> accountReturns = new Map<Id, Integer>();
        for (AggregateResult ar : [
            SELECT AccountId accId, COUNT(Id) cnt
            FROM Case
            WHERE AccountId IN :childIds
            AND (Type = 'Return' OR Subject LIKE '%return%')
            AND CreatedDate >= :yearStart
            GROUP BY AccountId
        ]) {
            accountReturns.put((Id) ar.get('accId'), (Integer) ar.get('cnt'));
        }

        result.childAccounts = new List<ChildAccountInfo>();
        for (Account child : children) {
            ChildAccountInfo info = new ChildAccountInfo();
            info.id = child.Id;
            info.name = child.Name.replace('Dansk Hørecenter — ', '').replace('Dansk Hørecenter - ', '');
            info.units = accountUnits.containsKey(child.Id) ? accountUnits.get(child.Id).intValue() : 0;
            info.revenue = accountRevenue.containsKey(child.Id) ? accountRevenue.get(child.Id).intValue() : 0;
            info.target = child.Antech_Reset_SOLL__c != null ? child.Antech_Reset_SOLL__c.intValue() : 0;
            info.returns = accountReturns.containsKey(child.Id) ? accountReturns.get(child.Id) : 0;
            info.returnRate = info.units > 0 ? ((Decimal) info.returns / info.units * 100).setScale(1) : 0;
            result.childAccounts.add(info);
        }

        // Portfolio: aggregate order line items by product across all children + parent
        Set<Id> allAccounts = new Set<Id>(childIds);
        allAccounts.add(accountId);

        result.portfolio = new List<PortfolioItem>();
        for (AggregateResult ar : [
            SELECT PricebookEntry.Product2Id prodId,
                   PricebookEntry.Product2.Name prodName,
                   SUM(Quantity) totalQty
            FROM OrderItem
            WHERE Order.AccountId IN :allAccounts
            AND Order.Status = 'Activated'
            AND Order.EffectiveDate >= :yearStart
            AND Order.EffectiveDate <= :yearEnd
            GROUP BY PricebookEntry.Product2Id, PricebookEntry.Product2.Name
            ORDER BY SUM(Quantity) DESC
        ]) {
            PortfolioItem pi = new PortfolioItem();
            pi.productId = (Id) ar.get('prodId');
            pi.name = (String) ar.get('prodName');
            pi.units = ((Decimal) ar.get('totalQty')).intValue();
            result.portfolio.add(pi);
        }

        // Calculate total units for mix %
        Integer totalUnits = 0;
        for (PortfolioItem pi : result.portfolio) totalUnits += pi.units;
        for (PortfolioItem pi : result.portfolio) {
            pi.pct = totalUnits > 0 ? Math.round(((Decimal) pi.units / totalUnits) * 100) : 0;
        }

        // Assets per product
        Map<Id, List<AssetInfo>> productAssets = new Map<Id, List<AssetInfo>>();
        for (Asset a : [
            SELECT Id, Name, SerialNumber, AccountId, Account.Name, Product2Id
            FROM Asset
            WHERE AccountId IN :allAccounts
            AND Product2Id != null
            ORDER BY Account.Name
            LIMIT 100
        ]) {
            if (!productAssets.containsKey(a.Product2Id)) {
                productAssets.put(a.Product2Id, new List<AssetInfo>());
            }
            AssetInfo ai = new AssetInfo();
            ai.id = a.Id;
            ai.serial = a.SerialNumber != null ? a.SerialNumber : a.Name;
            ai.location = a.Account.Name.replace('Dansk Hørecenter — ', '').replace('Dansk Hørecenter - ', '');
            productAssets.get(a.Product2Id).add(ai);
        }
        for (PortfolioItem pi : result.portfolio) {
            pi.assets = productAssets.containsKey(pi.productId) ? productAssets.get(pi.productId) : new List<AssetInfo>();
        }

        return result;
    }

    public class Enterprise360Data {
        @AuraEnabled public List<ChildAccountInfo> childAccounts;
        @AuraEnabled public List<PortfolioItem> portfolio;
    }

    public class ChildAccountInfo {
        @AuraEnabled public Id id;
        @AuraEnabled public String name;
        @AuraEnabled public Integer units;
        @AuraEnabled public Integer revenue;
        @AuraEnabled public Integer target;
        @AuraEnabled public Integer returns;
        @AuraEnabled public Decimal returnRate;
    }

    public class PortfolioItem {
        @AuraEnabled public Id productId;
        @AuraEnabled public String name;
        @AuraEnabled public Integer units;
        @AuraEnabled public Integer pct;
        @AuraEnabled public List<AssetInfo> assets;
    }

    public class AssetInfo {
        @AuraEnabled public Id id;
        @AuraEnabled public String serial;
        @AuraEnabled public String location;
    }
}
