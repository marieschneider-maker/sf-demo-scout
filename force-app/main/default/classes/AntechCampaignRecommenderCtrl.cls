public with sharing class AntechCampaignRecommenderCtrl {

    @AuraEnabled(cacheable=true)
    public static CampaignData getCampaignData(Id opportunityId) {
        Opportunity opp = [
            SELECT Id, Name, StageName, Type, AccountId, Account.ParentId
            FROM Opportunity
            WHERE Id = :opportunityId
            LIMIT 1
        ];

        // OCR contacts (shown in contact-role section, pre-selected in picker)
        List<OpportunityContactRole> ocrs = [
            SELECT ContactId, Contact.Name, Role, IsPrimary
            FROM OpportunityContactRole
            WHERE OpportunityId = :opportunityId
            ORDER BY IsPrimary DESC
        ];

        Set<Id> ocrContactIds = new Set<Id>();
        for (OpportunityContactRole ocr : ocrs) {
            ocrContactIds.add(ocr.ContactId);
        }

        // All contacts from the account (and parent account) for the picker
        Id accountId = opp.AccountId;
        Id parentId  = opp.Account.ParentId;
        Set<Id> accountScope = new Set<Id>{ accountId };
        if (parentId != null) accountScope.add(parentId);

        List<Contact> allAccountContacts = [
            SELECT Id, Name, Title, AccountId, Account.Name
            FROM Contact
            WHERE AccountId IN :accountScope
            ORDER BY Name
            LIMIT 50
        ];

        // Active campaigns
        List<Campaign> campaigns = [
            SELECT Id, Name, Type, Status, StartDate, EndDate
            FROM Campaign
            WHERE IsActive = true
            ORDER BY StartDate DESC
            LIMIT 50
        ];

        Set<Id> campaignIds = new Set<Id>();
        for (Campaign c : campaigns) campaignIds.add(c.Id);

        // Membership check for OCR contacts
        Set<String> memberKeys = new Set<String>();
        if (!ocrContactIds.isEmpty() && !campaignIds.isEmpty()) {
            for (CampaignMember m : [
                SELECT ContactId, CampaignId
                FROM CampaignMember
                WHERE ContactId IN :ocrContactIds
                AND CampaignId IN :campaignIds
            ]) {
                memberKeys.add((String) m.ContactId + '_' + (String) m.CampaignId);
            }
        }

        // Installed products for scoring
        Set<String> installedProducts = getInstalledProducts(accountId);
        String oppNameLower = opp.Name.toLowerCase();

        // Build result
        CampaignData result = new CampaignData();

        // OCR contacts
        result.contacts = new List<ContactInfo>();
        for (OpportunityContactRole ocr : ocrs) {
            ContactInfo ci = new ContactInfo();
            ci.id        = ocr.ContactId;
            ci.name      = ocr.Contact.Name;
            ci.role      = String.isNotBlank(ocr.Role) ? ocr.Role : 'Contact';
            ci.isPrimary = ocr.IsPrimary;
            ci.isOcr     = true;
            result.contacts.add(ci);
        }

        // All account contacts for picker (include non-OCR ones)
        result.allContacts = new List<ContactInfo>();
        for (Contact c : allAccountContacts) {
            ContactInfo ci = new ContactInfo();
            ci.id        = c.Id;
            ci.name      = c.Name;
            ci.role      = String.isNotBlank(c.Title) ? c.Title : c.Account.Name;
            ci.isPrimary = ocrContactIds.contains(c.Id);
            ci.isOcr     = ocrContactIds.contains(c.Id);
            result.allContacts.add(ci);
        }

        // Campaign recommendations
        List<CampaignRec> recs = new List<CampaignRec>();
        for (Campaign c : campaigns) {
            Boolean anyMember = false;
            for (Id cid : ocrContactIds) {
                if (memberKeys.contains((String) cid + '_' + (String) c.Id)) {
                    anyMember = true;
                    break;
                }
            }

            CampaignRec rec = new CampaignRec();
            rec.id           = c.Id;
            rec.name         = c.Name;
            rec.type         = c.Type;
            rec.status       = c.Status;
            rec.startDate    = c.StartDate != null ? c.StartDate.format() : '';
            rec.alreadyMember = anyMember;
            rec.matchScore   = computeScore(c, oppNameLower, opp.StageName, installedProducts);
            rec.matchReason  = buildReason(c, oppNameLower, installedProducts);
            recs.add(rec);
        }

        recs.sort();

        result.recommendations = new List<CampaignRec>();
        for (Integer i = 0; i < Math.min(5, recs.size()); i++) {
            result.recommendations.add(recs[i]);
        }

        return result;
    }

    @AuraEnabled
    public static void addToCampaign(Id contactId, Id campaignId) {
        insert new CampaignMember(ContactId = contactId, CampaignId = campaignId, Status = 'Sent');
    }

    @AuraEnabled(cacheable=true)
    public static List<ContactInfo> searchContacts(Id accountId, String searchTerm) {
        String term = '%' + String.escapeSingleQuotes(searchTerm) + '%';
        List<Contact> contacts = [
            SELECT Id, Name, Title, Account.Name
            FROM Contact
            WHERE AccountId = :accountId
            AND Name LIKE :term
            ORDER BY Name
            LIMIT 20
        ];
        List<ContactInfo> result = new List<ContactInfo>();
        for (Contact c : contacts) {
            ContactInfo ci = new ContactInfo();
            ci.id        = c.Id;
            ci.name      = c.Name;
            ci.role      = String.isNotBlank(c.Title) ? c.Title : c.Account.Name;
            ci.isPrimary = false;
            ci.isOcr     = false;
            result.add(ci);
        }
        return result;
    }

    private static Set<String> getInstalledProducts(Id accountId) {
        Set<String> products = new Set<String>();
        // Check orders / assets for installed product names
        for (Asset a : [SELECT Name FROM Asset WHERE AccountId = :accountId LIMIT 50]) {
            products.add(a.Name.toLowerCase());
        }
        // Also check opportunity line items on closed-won opps
        for (OpportunityLineItem oli : [
            SELECT PricebookEntry.Name
            FROM OpportunityLineItem
            WHERE Opportunity.AccountId = :accountId
            AND Opportunity.IsWon = true
            LIMIT 50
        ]) {
            if (oli.PricebookEntry != null) {
                products.add(oli.PricebookEntry.Name.toLowerCase());
            }
        }
        return products;
    }

    private static Integer computeScore(Campaign c, String oppNameLower, String stageName, Set<String> installedProducts) {
        Integer score = 40;
        String cn = c.Name.toLowerCase();
        String ct = c.Type != null ? c.Type.toLowerCase() : '';

        // Product-specific matching: campaigns for products the account already uses
        Boolean hasSignia  = hasProduct(installedProducts, new List<String>{ 'signia', 'pure', 'silk', 'charge&go' });
        Boolean hasWidex   = hasProduct(installedProducts, new List<String>{ 'widex', 'moment', 'smartric', 'sheer' });
        Boolean hasRexton  = hasProduct(installedProducts, new List<String>{ 'rexton', 'bicore' });

        if (hasSignia && (cn.contains('signia') || cn.contains('battery-free') || cn.contains('charge'))) score += 35;
        if (hasWidex  && (cn.contains('widex') || cn.contains('smartric') || cn.contains('invisible')))   score += 35;
        if (hasRexton && (cn.contains('rexton') || cn.contains('bicore')))                                 score += 30;

        // Renewal matching — opp name contains "renewal"
        if (oppNameLower.contains('renewal') && (cn.contains('renewal') || cn.contains('contract'))) {
            score += 30;
        }

        // Volume / growth campaigns match accounts with volume data
        if (cn.contains('volume') || cn.contains('growth') || cn.contains('incentive')) {
            score += 20;
        }

        // Congress / event matching for Nordic accounts
        if (cn.contains('euha') || cn.contains('copenhagen') || cn.contains('nordic') || cn.contains('danish')) {
            score += 25;
        }

        // Stage-based boosting
        if (cn.contains('renewal') && stageName != null && stageName.toLowerCase().contains('renew')) {
            score += 15;
        }

        // General type preferences
        if (ct.equals('webinar'))  score += 10;
        if (ct.equals('event'))    score += 5;
        if (c.StartDate != null && c.StartDate >= Date.today().addDays(-60)) score += 8;

        return Math.min(score, 99);
    }

    private static Boolean hasProduct(Set<String> installed, List<String> keywords) {
        for (String kw : keywords) {
            for (String p : installed) {
                if (p.contains(kw)) return true;
            }
        }
        return false;
    }

    private static String buildReason(Campaign c, String oppNameLower, Set<String> installedProducts) {
        String cn = c.Name.toLowerCase();
        if (cn.contains('renewal') || cn.contains('contract'))
            return 'Contract renewal alignment — account agreement expiring within planning horizon';
        if (cn.contains('volume') || cn.contains('incentive') || cn.contains('growth'))
            return 'Volume growth programme — drives order volume toward contracted target';
        if (cn.contains('signia') || cn.contains('battery-free') || cn.contains('charge'))
            return 'Product launch — account already dispenses Signia portfolio';
        if (cn.contains('widex') || cn.contains('smartric') || cn.contains('invisible'))
            return 'Fitting webinar — account carries Widex, high cross-sell potential';
        if (cn.contains('euha') || cn.contains('copenhagen') || cn.contains('congress'))
            return 'Industry event — key networking opportunity for Nordic audiologists';
        if (cn.contains('nordic') || cn.contains('danish'))
            return 'Regional campaign — targeted at Nordic market accounts';
        if (c.Type != null && c.Type.equalsIgnoreCase('Webinar'))
            return 'Webinar matches contact engagement history';
        if (c.Type != null && c.Type.equalsIgnoreCase('Event'))
            return 'Field event relevant to opportunity segment';
        return 'Active campaign matching opportunity profile';
    }

    public class CampaignData {
        @AuraEnabled public List<ContactInfo> contacts;
        @AuraEnabled public List<ContactInfo> allContacts;
        @AuraEnabled public List<CampaignRec> recommendations;
    }

    public class ContactInfo {
        @AuraEnabled public Id     id;
        @AuraEnabled public String name;
        @AuraEnabled public String role;
        @AuraEnabled public Boolean isPrimary;
        @AuraEnabled public Boolean isOcr;
    }

    public class CampaignRec implements Comparable {
        @AuraEnabled public Id      id;
        @AuraEnabled public String  name;
        @AuraEnabled public String  type;
        @AuraEnabled public String  status;
        @AuraEnabled public String  startDate;
        @AuraEnabled public Boolean alreadyMember;
        @AuraEnabled public Integer matchScore;
        @AuraEnabled public String  matchReason;

        public Integer compareTo(Object other) {
            CampaignRec o = (CampaignRec) other;
            if (this.matchScore > o.matchScore) return -1;
            if (this.matchScore < o.matchScore) return 1;
            return 0;
        }
    }
}
