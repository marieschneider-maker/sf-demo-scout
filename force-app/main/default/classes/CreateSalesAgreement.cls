public with sharing class CreateSalesAgreement {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID')
        public String accountId;

        @InvocableVariable(required=false description='Product family: Signia, Widex, or Accessories. Defaults to Signia.')
        public String productFamily;

        @InvocableVariable(required=false description='Expected order volume in units')
        public Integer estimatedVolume;

        @InvocableVariable(required=false description='Agreement start date in YYYY-MM-DD format. Defaults to first of next month.')
        public String startDate;

        @InvocableVariable(required=false description='Agreement end date in YYYY-MM-DD format. Defaults to 12 months after start.')
        public String endDate;

        @InvocableVariable(required=false description='Additional notes about the agreement')
        public String description;
    }

    public class Output {
        @InvocableVariable(description='The ID of the created Sales Agreement record')
        public String salesAgreementId;

        @InvocableVariable(description='Confirmation message with agreement details')
        public String resultMessage;
    }

    @InvocableMethod(
        label='Create Sales Agreement'
        description='Creates a Sales Agreement (Rahmenvertrag / framework agreement) for a customer account. Used by the Visit Report agent when the rep discusses order volumes, framework contracts, or long-term purchasing commitments.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                Account acc = [SELECT Id, Name, Antech_Rebate_Tier__c FROM Account WHERE Id = :inp.accountId LIMIT 1];

                String prodFamily = String.isNotBlank(inp.productFamily) ? inp.productFamily : 'Signia';
                String rebateTier = String.isNotBlank(acc.Antech_Rebate_Tier__c) ? acc.Antech_Rebate_Tier__c : 'Bronze';

                // Compute start date: first of next month by default
                Date startDateVal;
                if (String.isNotBlank(inp.startDate)) {
                    startDateVal = Date.valueOf(inp.startDate);
                } else {
                    Date today = Date.today();
                    startDateVal = Date.newInstance(today.year(), today.month(), 1).addMonths(1);
                }

                // Compute end date: startDate + 12 months by default
                Date endDateVal = String.isNotBlank(inp.endDate)
                    ? Date.valueOf(inp.endDate)
                    : startDateVal.addMonths(12);

                SalesAgreement sa = new SalesAgreement(
                    Name = prodFamily + ' Agreement — ' + acc.Name,
                    AccountId = inp.accountId,
                    StartDate = startDateVal,
                    EndDate = endDateVal,
                    AgreementType = 'Volume',
                    ProductLevel = 'Product',
                    Status = 'Draft',
                    ScheduleFrequency = 'Monthly',
                    ScheduleCount = 12,
                    Description = inp.description,
                    WSA_Product_Family__c = prodFamily,
                    WSA_Estimated_Volume__c = inp.estimatedVolume != null ? Decimal.valueOf(inp.estimatedVolume) : null,
                    WSA_Rebate_Tier__c = rebateTier
                );
                insert sa;

                out.salesAgreementId = sa.Id;
                out.resultMessage = 'Sales Agreement "' + sa.Name + '" created (Draft) starting ' + startDateVal.format() + ', ending ' + endDateVal.format() + '. Rebate tier: ' + rebateTier + '.';
            } catch (Exception e) {
                out.resultMessage = 'Error creating sales agreement: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}