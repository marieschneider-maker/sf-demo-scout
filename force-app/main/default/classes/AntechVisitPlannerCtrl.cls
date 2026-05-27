public with sharing class AntechVisitPlannerCtrl {

    public class AccountVisit {
        @AuraEnabled public String  id;
        @AuraEnabled public String  name;
        @AuraEnabled public String  segment;
        @AuraEnabled public String  city;
        @AuraEnabled public String  street;
        @AuraEnabled public String  postalCode;
        @AuraEnabled public Decimal annualSpend;
        @AuraEnabled public String  contractExpiryDate;
        @AuraEnabled public Integer daysUntilExpiry;
        @AuraEnabled public String  visitPriority;
        @AuraEnabled public String  installedEquipment;
        @AuraEnabled public String  renewalStatus;
        @AuraEnabled public String  lastVisitDate;
        @AuraEnabled public Integer vetCount;
        @AuraEnabled public Boolean scheduledToday;
        @AuraEnabled public Decimal resetISTRatio;
    }

    @AuraEnabled(cacheable=true)
    public static List<AccountVisit> getVisitList(
        String segmentFilter,
        String productFilter,
        String priorityFilter,
        String minSpendFilter
    ) {
        List<Account> accounts = [
            SELECT Id, Name,
                   Antech_Customer_Segment__c,
                   Antech_Total_Annual_Spend__c,
                   Antech_Contract_Expiry_Date__c,
                   Antech_Contract_Days_Until_Expiry__c,
                   Antech_Visit_Priority__c,
                   Antech_Installed_Equipment__c,
                   Antech_Renewal_Status__c,
                   Antech_Last_Visit_Date__c,
                   Antech_Vet_Count__c,
                   Antech_Reset_IST_Ratio__c,
                   BillingCity,
                   BillingStreet,
                   BillingPostalCode
            FROM Account
            WHERE Antech_Visit_Priority__c != null
              AND OwnerId = :UserInfo.getUserId()
            ORDER BY Antech_Contract_Days_Until_Expiry__c ASC NULLS LAST,
                     Antech_Total_Annual_Spend__c DESC NULLS LAST
            LIMIT 50
        ];

        // Check which accounts have an Event scheduled today for current user
        Set<Id> accountIds = new Set<Id>();
        for (Account acc : accounts) accountIds.add(acc.Id);

        Set<Id> scheduledTodayIds = new Set<Id>();
        Date today = Date.today();
        for (Event e : [
            SELECT WhatId FROM Event
            WHERE WhatId IN :accountIds
              AND OwnerId = :UserInfo.getUserId()
              AND ActivityDate = :today
              AND Type = 'Visit'
        ]) {
            scheduledTodayIds.add(e.WhatId);
        }

        List<AccountVisit> results = new List<AccountVisit>();
        for (Account acc : accounts) {
            if (String.isNotBlank(segmentFilter) && acc.Antech_Customer_Segment__c != segmentFilter) continue;
            if (String.isNotBlank(productFilter)) {
                String equipment = acc.Antech_Installed_Equipment__c != null
                    ? acc.Antech_Installed_Equipment__c.toLowerCase() : '';
                if (!equipment.contains(productFilter.toLowerCase())) continue;
            }
            if (String.isNotBlank(priorityFilter) && acc.Antech_Visit_Priority__c != priorityFilter) continue;
            if (String.isNotBlank(minSpendFilter)) {
                Decimal minSpend = Decimal.valueOf(minSpendFilter);
                if (acc.Antech_Total_Annual_Spend__c == null || acc.Antech_Total_Annual_Spend__c < minSpend) continue;
            }

            AccountVisit av = new AccountVisit();
            av.id                = acc.Id;
            av.name              = acc.Name;
            av.segment           = acc.Antech_Customer_Segment__c;
            av.city              = acc.BillingCity;
            av.street            = acc.BillingStreet;
            av.postalCode        = acc.BillingPostalCode;
            av.annualSpend       = acc.Antech_Total_Annual_Spend__c;
            av.visitPriority     = acc.Antech_Visit_Priority__c;
            av.installedEquipment = acc.Antech_Installed_Equipment__c;
            av.renewalStatus     = acc.Antech_Renewal_Status__c;
            av.vetCount          = acc.Antech_Vet_Count__c != null ? Integer.valueOf(acc.Antech_Vet_Count__c) : null;
            av.daysUntilExpiry   = acc.Antech_Contract_Days_Until_Expiry__c != null
                                    ? Integer.valueOf(acc.Antech_Contract_Days_Until_Expiry__c) : null;
            av.contractExpiryDate = acc.Antech_Contract_Expiry_Date__c != null
                                    ? acc.Antech_Contract_Expiry_Date__c.format() : null;
            av.lastVisitDate     = acc.Antech_Last_Visit_Date__c != null
                                    ? acc.Antech_Last_Visit_Date__c.format() : null;
            av.scheduledToday    = scheduledTodayIds.contains(acc.Id);
            av.resetISTRatio     = acc.Antech_Reset_IST_Ratio__c;
            results.add(av);
        }
        return results;
    }

    @AuraEnabled(cacheable=true)
    public static List<VisitEvent> getTodayVisits() {
        Date today = Date.today();
        List<VisitEvent> results = new List<VisitEvent>();
        for (Event e : [
            SELECT Id, Subject, ActivityDate, StartDateTime,
                   WhatId, What.Name, Description,
                   Account.BillingCity, Account.BillingStreet
            FROM Event
            WHERE OwnerId = :UserInfo.getUserId()
              AND ActivityDate = :today
              AND Type = 'Visit'
            ORDER BY StartDateTime ASC NULLS LAST
        ]) {
            VisitEvent ve = new VisitEvent();
            ve.id          = e.Id;
            ve.subject     = e.Subject;
            ve.accountId   = e.WhatId;
            ve.accountName = e.What != null ? e.What.Name : '';
            ve.description = e.Description;
            ve.city        = e.Account != null ? e.Account.BillingCity : '';
            ve.street      = e.Account != null ? e.Account.BillingStreet : '';
            ve.startTime   = e.StartDateTime != null
                ? e.StartDateTime.format('HH:mm') : '';
            results.add(ve);
        }
        return results;
    }

    @AuraEnabled
    public static Id scheduleVisit(Id accountId, String accountName, String visitTime) {
        return scheduleVisitOnDate(accountId, accountName, visitTime, null);
    }

    @AuraEnabled
    public static Id scheduleVisitOnDate(Id accountId, String accountName, String visitTime, String visitDate) {
        Date targetDate = String.isNotBlank(visitDate) ? Date.valueOf(visitDate) : Date.today();
        Integer hour = 9, minute = 0;
        if (String.isNotBlank(visitTime) && visitTime.contains(':')) {
            List<String> parts = visitTime.split(':');
            try { hour   = Integer.valueOf(parts[0]); } catch(Exception ex) {}
            try { minute = Integer.valueOf(parts[1]); } catch(Exception ex) {}
        }
        DateTime startDt = DateTime.newInstance(targetDate, Time.newInstance(hour, minute, 0, 0));
        DateTime endDt   = startDt.addMinutes(30);

        Event e = new Event(
            Subject     = 'Visit: ' + accountName,
            Type        = 'Visit',
            WhatId      = accountId,
            StartDateTime = startDt,
            EndDateTime   = endDt,
            Description = 'Planned via Visit Planner'
        );
        insert e;
        return e.Id;
    }

    @AuraEnabled
    public static void logVisit(Id accountId) {
        update new Account(Id = accountId, Antech_Last_Visit_Date__c = Date.today());
    }

    private static DateTime buildStartDateTime(String timeStr) {
        Date today = Date.today();
        Integer hour = 9, minute = 0;
        if (String.isNotBlank(timeStr) && timeStr.contains(':')) {
            List<String> parts = timeStr.split(':');
            try { hour   = Integer.valueOf(parts[0]); } catch(Exception e) {}
            try { minute = Integer.valueOf(parts[1]); } catch(Exception e) {}
        }
        return DateTime.newInstance(today, Time.newInstance(hour, minute, 0, 0));
    }

    public class VisitEvent {
        @AuraEnabled public String id;
        @AuraEnabled public String subject;
        @AuraEnabled public String accountId;
        @AuraEnabled public String accountName;
        @AuraEnabled public String description;
        @AuraEnabled public String city;
        @AuraEnabled public String street;
        @AuraEnabled public String startTime;
    }
}
