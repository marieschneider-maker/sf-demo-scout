public with sharing class CreateOpportunity {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID')
        public String accountId;

        @InvocableVariable(required=true description='The product or product family being discussed, e.g. Signia IX, Widex Moment')
        public String productName;

        @InvocableVariable(required=false description='Estimated deal amount in EUR')
        public Decimal amount;

        @InvocableVariable(required=false description='Expected close date in YYYY-MM-DD format. Defaults to 90 days from now.')
        public String closeDate;

        @InvocableVariable(required=false description='Opportunity stage. Defaults to Qualification. Use Proposal/Quote for stronger signals.')
        public String stageName;

        @InvocableVariable(required=false description='Additional context about the opportunity')
        public String description;
    }

    public class Output {
        @InvocableVariable(description='The ID of the created Opportunity record')
        public String opportunityId;

        @InvocableVariable(description='Confirmation message with opportunity details')
        public String resultMessage;
    }

    @InvocableMethod(
        label='Create Opportunity'
        description='Creates an Opportunity record to capture a sales pipeline entry. Used by the Visit Report agent when buying signals are detected during a visit conversation.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                Account acc = [SELECT Id, Name FROM Account WHERE Id = :inp.accountId LIMIT 1];

                List<RecordType> rts = [
                    SELECT Id FROM RecordType
                    WHERE SObjectType = 'Opportunity' AND DeveloperName = 'SimpleOpportunity'
                    LIMIT 1
                ];

                Date closeDateVal = String.isNotBlank(inp.closeDate)
                    ? Date.valueOf(inp.closeDate)
                    : Date.today().addDays(90);

                String stage = String.isNotBlank(inp.stageName) ? inp.stageName : 'Qualification';

                Opportunity opp = new Opportunity(
                    Name = inp.productName + ' — ' + acc.Name,
                    AccountId = inp.accountId,
                    StageName = stage,
                    CloseDate = closeDateVal,
                    Amount = inp.amount,
                    Description = inp.description
                );

                if (!rts.isEmpty()) {
                    opp.RecordTypeId = rts[0].Id;
                }

                insert opp;

                out.opportunityId = opp.Id;
                out.resultMessage = 'Opportunity "' + opp.Name + '" created in stage ' + stage + ', close date ' + closeDateVal.format() + '.';
            } catch (Exception e) {
                out.resultMessage = 'Error creating opportunity: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}