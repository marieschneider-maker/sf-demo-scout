public with sharing class UpdateAccountVisitInfo {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID to update')
        public String accountId;

        @InvocableVariable(required=false description='Date of the visit in YYYY-MM-DD format')
        public String lastVisitDate;

        @InvocableVariable(required=false description='Recommended date for next visit in YYYY-MM-DD format')
        public String nextVisitRecommended;

        @InvocableVariable(required=false description='Competitive threat level: Low, Medium, or High')
        public String competitiveThreat;

        @InvocableVariable(required=false description='Estimated annual revenue potential as a number')
        public String revenuePotential;

        @InvocableVariable(required=false description='Description of installed hearing aid equipment at the customer site')
        public String installedEquipment;

        @InvocableVariable(required=false description='Contract renewal status: Active, Expiring Soon, Expired, or Renewed')
        public String renewalStatus;

        @InvocableVariable(required=false description='Territory code for the account, max 10 characters')
        public String territoryCode;
    }

    public class Output {
        @InvocableVariable(description='Confirmation message with what was updated')
        public String resultMessage;
    }

    @InvocableMethod(
        label='Update Account Visit Information'
        description='Updates an Account record with visit management fields, revenue intelligence, and competitive threat information after a sales visit. Used by the Visit Report agent to capture visit outcomes.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                Account acc = [SELECT Id FROM Account WHERE Id = :inp.accountId LIMIT 1];
                List<String> updated = new List<String>();

                if (String.isNotBlank(inp.lastVisitDate)) {
                    acc.Antech_Last_Visit_Date__c = Date.valueOf(inp.lastVisitDate);
                    updated.add('Last Visit Date');
                }
                if (String.isNotBlank(inp.nextVisitRecommended)) {
                    acc.Antech_Next_Visit_Recommended__c = Date.valueOf(inp.nextVisitRecommended);
                    updated.add('Next Visit Recommended');
                }
                if (String.isNotBlank(inp.competitiveThreat)) {
                    acc.Antech_Competitive_Threat__c = inp.competitiveThreat;
                    updated.add('Competitive Threat');
                }
                if (String.isNotBlank(inp.revenuePotential)) {
                    acc.Antech_Revenue_Potential__c = Decimal.valueOf(inp.revenuePotential);
                    updated.add('Revenue Potential');
                }
                if (String.isNotBlank(inp.installedEquipment)) {
                    acc.Antech_Installed_Equipment__c = inp.installedEquipment;
                    updated.add('Installed Equipment');
                }
                if (String.isNotBlank(inp.renewalStatus)) {
                    acc.Antech_Renewal_Status__c = inp.renewalStatus;
                    updated.add('Renewal Status');
                }
                if (String.isNotBlank(inp.territoryCode)) {
                    acc.Antech_Territory_Code__c = inp.territoryCode;
                    updated.add('Territory Code');
                }

                update acc;
                out.resultMessage = 'Account updated successfully. Fields updated: ' + String.join(updated, ', ');
            } catch (Exception e) {
                out.resultMessage = 'Error updating account: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}