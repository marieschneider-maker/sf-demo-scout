public with sharing class AntechUpsellCtrl {

    public class ProductItem {
        @AuraEnabled public String pbeId;
        @AuraEnabled public String productId;
        @AuraEnabled public String name;
        @AuraEnabled public Decimal unitPrice;
    }

    @AuraEnabled(cacheable=true)
    public static List<ProductItem> getProducts() {
        Set<String> families = new Set<String>{ 'Diagnostic Equipment', 'Reagents and Consumables', 'Services' };
        Set<String> names    = new Set<String>{ 'Antech Service Contract', 'SediVue Dx Analyzer', 'VetOS Enterprise', 'VetConnect PLUS Subscription' };

        List<PricebookEntry> entries = [
            SELECT Id, Product2Id, Product2.Name, UnitPrice
            FROM   PricebookEntry
            WHERE  Pricebook2.IsStandard = true
            AND    IsActive = true
            AND    (Product2.Family IN :families OR Product2.Name IN :names)
            AND    Product2.IsActive = true
            ORDER BY Product2.Name
        ];

        List<ProductItem> items = new List<ProductItem>();
        for (PricebookEntry pbe : entries) {
            ProductItem item = new ProductItem();
            item.pbeId     = pbe.Id;
            item.productId = pbe.Product2Id;
            item.name      = pbe.Product2.Name;
            item.unitPrice = pbe.UnitPrice;
            items.add(item);
        }
        return items;
    }

    @AuraEnabled
    public static String createUpsellOpportunity(
        String accountId,
        String oppName,
        String stageName,
        String closeDate,
        String lineItemsJson
    ) {
        List<RecordType> rts = [
            SELECT Id FROM RecordType
            WHERE SObjectType = 'Opportunity' AND DeveloperName = 'SimpleOpportunity'
            LIMIT 1
        ];

        Date closeDateVal = String.isNotBlank(closeDate)
            ? Date.valueOf(closeDate)
            : Date.today().addDays(60);

        Opportunity opp = new Opportunity(
            Name        = oppName,
            AccountId   = accountId,
            StageName   = stageName,
            CloseDate   = closeDateVal,
            Pricebook2Id = '01sJ9000000J8hqIAC'
        );
        if (!rts.isEmpty()) opp.RecordTypeId = rts[0].Id;
        insert opp;

        List<Object> lines = (List<Object>) JSON.deserializeUntyped(lineItemsJson);
        List<OpportunityLineItem> olis = new List<OpportunityLineItem>();
        for (Object raw : lines) {
            Map<String, Object> line = (Map<String, Object>) raw;
            Decimal qty       = Decimal.valueOf(String.valueOf(line.get('qty')));
            Decimal unitPrice = Decimal.valueOf(String.valueOf(line.get('unitPrice')));
            olis.add(new OpportunityLineItem(
                OpportunityId     = opp.Id,
                PricebookEntryId  = (String) line.get('pbeId'),
                Quantity          = qty,
                UnitPrice         = unitPrice
            ));
        }
        if (!olis.isEmpty()) insert olis;

        return opp.Id;
    }
}
