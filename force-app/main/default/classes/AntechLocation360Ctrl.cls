public with sharing class AntechLocation360Ctrl {

    @AuraEnabled(cacheable=true)
    public static LocationData getLocationData(Id accountId) {
        LocationData result = new LocationData();

        result.assets = [
            SELECT Id, Name, Antech_Install_Date__c, Antech_Performance_Status__c,
                   Antech_Avg_Uptime_Hours__c, Antech_Total_Service_Cost__c
            FROM Asset
            WHERE AccountId = :accountId
            ORDER BY Antech_Install_Date__c DESC
            LIMIT 20
        ];

        result.orders = [
            SELECT Id, OrderNumber, EffectiveDate, Status, TotalAmount
            FROM Order
            WHERE AccountId = :accountId
            ORDER BY EffectiveDate DESC
            LIMIT 20
        ];

        result.opportunities = [
            SELECT Id, Name, StageName, Amount, CloseDate
            FROM Opportunity
            WHERE AccountId = :accountId
            ORDER BY CloseDate DESC
            LIMIT 20
        ];

        result.serviceCases = [
            SELECT Id, CaseNumber, Subject, Status, Priority, Antech_Service_Cost__c, CreatedDate
            FROM Case
            WHERE AccountId = :accountId AND Type = 'Service'
            ORDER BY CreatedDate DESC
            LIMIT 20
        ];

        result.returnCases = [
            SELECT Id, CaseNumber, Subject, Status, Priority, CreatedDate
            FROM Case
            WHERE AccountId = :accountId AND (Type = 'Return' OR Subject LIKE '%return%' OR Subject LIKE '%Return%')
            ORDER BY CreatedDate DESC
            LIMIT 20
        ];

        return result;
    }

    public class LocationData {
        @AuraEnabled public List<Asset> assets;
        @AuraEnabled public List<Order> orders;
        @AuraEnabled public List<Opportunity> opportunities;
        @AuraEnabled public List<Case> serviceCases;
        @AuraEnabled public List<Case> returnCases;
    }
}
