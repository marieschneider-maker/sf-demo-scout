public without sharing class WSA_CreateCaseAndReturnOrder {

    @InvocableMethod(
        label='Create Return Case and Return Order'
        description='Creates a high-priority Case linked to the asset and account, then creates a ReturnOrder linked to that Case. Returns case number, return order number, and a return label URL for display in the agent conversation and downstream notification flow.'
    )
    public static List<OutputParameters> execute(List<InputParameters> inputs) {
        List<OutputParameters> outputs = new List<OutputParameters>();
        for (InputParameters input : inputs) {
            OutputParameters output = new OutputParameters();
            try {
                // Query asset name for Case subject
                List<Asset> assets = [SELECT Id, Name FROM Asset WHERE Id = :input.assetId LIMIT 1];
                String assetName = assets.isEmpty() ? 'Device' : assets[0].Name;

                // 1. Create Case
                Case c = new Case();
                c.AccountId   = input.accountId;
                c.ContactId   = input.contactId;
                c.AssetId     = input.assetId;
                c.Subject     = 'Device Return — ' + assetName;
                c.Description = input.issueContext;
                c.Status      = 'New';
                c.Priority    = 'High';
                c.Origin      = 'Web';
                c.Type        = 'Repair';
                insert c;

                // Re-query to get CaseNumber (auto-generated)
                c = [SELECT Id, CaseNumber, OwnerId FROM Case WHERE Id = :c.Id LIMIT 1];

                // 2. Create ReturnOrder
                ReturnOrder ro = new ReturnOrder();
                ro.AccountId   = input.accountId;
                ro.ContactId   = input.contactId;
                ro.CaseId      = c.Id;
                ro.Status      = 'Draft';
                ro.put('SDO_OMS_Replacement_Method__c', input.replacementMethod);
                ro.ExpectedArrivalDate = Date.today().addDays(7);
                insert ro;

                // Re-query for ReturnOrderNumber
                ro = [SELECT Id, ReturnOrderNumber FROM ReturnOrder WHERE Id = :ro.Id LIMIT 1];

                String labelUrl = 'https://returns.ws-audiology.com/label/' + ro.ReturnOrderNumber;

                // Set Description on ReturnOrder with label URL
                ro.Description = 'Return label: ' + labelUrl;
                update ro;

                output.caseId           = c.Id;
                output.caseNumber       = c.CaseNumber;
                output.returnOrderId    = ro.Id;
                output.returnOrderNumber = ro.ReturnOrderNumber;
                output.returnLabelUrl   = labelUrl;

            } catch (Exception ex) {
                output.caseId            = null;
                output.caseNumber        = 'ERROR: ' + ex.getMessage();
                output.returnOrderId     = null;
                output.returnOrderNumber = null;
                output.returnLabelUrl    = null;
            }
            outputs.add(output);
        }
        return outputs;
    }

    public class InputParameters {
        @InvocableVariable(
            required=true
            label='Asset Id'
            description='Salesforce Id of the Asset being returned. The agent maps this from the WSA_LookupAsset output.'
        )
        public String assetId;

        @InvocableVariable(
            required=true
            label='Account Id'
            description='Salesforce Id of the Account (audiologist practice) linked to the return.'
        )
        public String accountId;

        @InvocableVariable(
            required=false
            label='Contact Id'
            description='Salesforce Id of the Contact (audiologist) linked to the case.'
        )
        public String contactId;

        @InvocableVariable(
            required=false
            label='Issue Context'
            description='Agent-collected description of the device issue or return reason. Maps to Case Description.'
        )
        public String issueContext;

        @InvocableVariable(
            required=false
            label='Replacement Method'
            description='Repair or Replace — the audiologist preferred resolution. Maps to SDO_OMS_Replacement_Method__c on ReturnOrder.'
        )
        public String replacementMethod;
    }

    public class OutputParameters {
        @InvocableVariable(label='Case Id'             description='Salesforce Id of the newly created Case.')
        public String caseId;

        @InvocableVariable(label='Case Number'         description='Auto-generated case number (e.g. 00001042) for display in the agent conversation.')
        public String caseNumber;

        @InvocableVariable(label='Return Order Id'     description='Salesforce Id of the newly created ReturnOrder.')
        public String returnOrderId;

        @InvocableVariable(label='Return Order Number' description='Auto-generated return order number for display in the agent conversation.')
        public String returnOrderNumber;

        @InvocableVariable(label='Return Label URL'    description='Static placeholder URL for the pre-paid return shipping label.')
        public String returnLabelUrl;
    }
}
