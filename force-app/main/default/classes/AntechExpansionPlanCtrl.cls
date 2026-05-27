public with sharing class AntechExpansionPlanCtrl {

    @AuraEnabled(cacheable=true)
    public static ExpansionData getExpansionData(Id parentAccountId) {
        List<Account> children = [
            SELECT Id, Name, Antech_Location_Type__c, Antech_Rollout_Status__c,
                   Antech_Location_Annual_Spend__c, Antech_Training_Complete__c,
                   Antech_VetOS_Activated__c, Antech_Low_Sample_Flags__c,
                   Antech_Expansion_Priority__c, Antech_Expansion_Stage__c,
                   Antech_Estimated_Annual_Potential__c, Antech_Current_Vendor__c,
                   Antech_Vet_Count__c, BillingCity
            FROM Account
            WHERE ParentId = :parentAccountId
            ORDER BY Antech_Location_Type__c ASC, Antech_Location_Annual_Spend__c DESC NULLS LAST
        ];

        // Check which prospects already have an open expansion opportunity
        Set<Id> prospectIds = new Set<Id>();
        for (Account a : children) {
            if (a.Antech_Location_Type__c == 'Prospect') prospectIds.add(a.Id);
        }
        Set<Id> hasOpenOpp = new Set<Id>();
        if (!prospectIds.isEmpty()) {
            for (Opportunity o : [
                SELECT AccountId FROM Opportunity
                WHERE AccountId IN :prospectIds
                AND IsClosed = false
            ]) {
                hasOpenOpp.add(o.AccountId);
            }
        }

        ExpansionData result = new ExpansionData();
        result.activeLocations = new List<LocationInfo>();
        result.prospectLocations = new List<LocationInfo>();

        Decimal totalActiveSpend = 0;
        Decimal totalProspectPotential = 0;

        for (Account a : children) {
            LocationInfo li = new LocationInfo();
            li.id = a.Id;
            li.name = a.Name;
            li.city = a.BillingCity;
            li.vetCount = a.Antech_Vet_Count__c != null ? a.Antech_Vet_Count__c.intValue() : 0;

            if (a.Antech_Location_Type__c == 'Prospect') {
                li.expansionPriority = a.Antech_Expansion_Priority__c;
                li.expansionStage = String.isNotBlank(a.Antech_Expansion_Stage__c)
                    ? a.Antech_Expansion_Stage__c : 'Identified';
                li.estimatedPotential = a.Antech_Estimated_Annual_Potential__c;
                li.currentVendor = a.Antech_Current_Vendor__c;
                li.hasOpenOpportunity = hasOpenOpp.contains(a.Id);
                if (a.Antech_Estimated_Annual_Potential__c != null)
                    totalProspectPotential += a.Antech_Estimated_Annual_Potential__c;
                result.prospectLocations.add(li);
            } else {
                li.rolloutStatus = a.Antech_Rollout_Status__c;
                li.annualSpend = a.Antech_Location_Annual_Spend__c;
                li.trainingComplete = a.Antech_Training_Complete__c;
                li.vetOSActivated = a.Antech_VetOS_Activated__c;
                li.lowSampleFlags = a.Antech_Low_Sample_Flags__c != null
                    ? a.Antech_Low_Sample_Flags__c.intValue() : 0;
                if (a.Antech_Location_Annual_Spend__c != null)
                    totalActiveSpend += a.Antech_Location_Annual_Spend__c;
                result.activeLocations.add(li);
            }
        }

        result.totalActiveLocations = result.activeLocations.size();
        result.totalProspectLocations = result.prospectLocations.size();
        result.totalActiveSpend = totalActiveSpend;
        result.totalProspectPotential = totalProspectPotential;

        return result;
    }

    @AuraEnabled
    public static Id createExpansionOpportunity(Id accountId, String accountName) {
        Opportunity opp = new Opportunity(
            Name = accountName + ' — Expansion',
            AccountId = accountId,
            StageName = 'Discovery',
            CloseDate = Date.today().addMonths(4),
            Amount = null
        );
        insert opp;
        return opp.Id;
    }

    @AuraEnabled
    public static void updateExpansionStage(Id accountId, String stage) {
        update new Account(Id = accountId, Antech_Expansion_Stage__c = stage);
    }

    public class ExpansionData {
        @AuraEnabled public List<LocationInfo> activeLocations;
        @AuraEnabled public List<LocationInfo> prospectLocations;
        @AuraEnabled public Integer totalActiveLocations;
        @AuraEnabled public Integer totalProspectLocations;
        @AuraEnabled public Decimal totalActiveSpend;
        @AuraEnabled public Decimal totalProspectPotential;
    }

    public class LocationInfo {
        @AuraEnabled public Id id;
        @AuraEnabled public String name;
        @AuraEnabled public String city;
        @AuraEnabled public Integer vetCount;
        // Active
        @AuraEnabled public String rolloutStatus;
        @AuraEnabled public Decimal annualSpend;
        @AuraEnabled public Boolean trainingComplete;
        @AuraEnabled public Boolean vetOSActivated;
        @AuraEnabled public Integer lowSampleFlags;
        // Prospect
        @AuraEnabled public String expansionPriority;
        @AuraEnabled public String expansionStage;
        @AuraEnabled public Decimal estimatedPotential;
        @AuraEnabled public String currentVendor;
        @AuraEnabled public Boolean hasOpenOpportunity;
    }
}
