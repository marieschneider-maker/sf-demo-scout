public with sharing class AntechTopPerformers {

    @InvocableMethod(
        label='Get Top Performing Locations'
        description='Given a parent account ID, returns the top 3 child locations ranked by annual spend with a summary recommendation for Barkley Copilot.'
    )
    public static List<OutputParameters> execute(List<InputParameters> inputs) {
        List<OutputParameters> outputs = new List<OutputParameters>();

        for (InputParameters input : inputs) {
            OutputParameters output = new OutputParameters();

            if (String.isBlank(input.parentAccountId)) {
                output.formattedResult = 'Error: parentAccountId is required.';
                outputs.add(output);
                continue;
            }

            List<Account> topLocations = [
                SELECT Id, Name,
                       Antech_Location_Annual_Spend__c,
                       Antech_Rollout_Status__c,
                       Antech_Training_Complete__c,
                       Antech_VetOS_Activated__c
                FROM Account
                WHERE ParentId = :input.parentAccountId
                ORDER BY Antech_Location_Annual_Spend__c DESC NULLS LAST
                LIMIT 3
            ];

            if (topLocations.isEmpty()) {
                output.formattedResult = 'No child locations found for this account.';
                outputs.add(output);
                continue;
            }

            // Calculate total spend across all child locations for the percentage
            AggregateResult[] totals = [
                SELECT SUM(Antech_Location_Annual_Spend__c) totalSpend
                FROM Account
                WHERE ParentId = :input.parentAccountId
            ];
            Decimal totalSpend = (totals != null && !totals.isEmpty() && totals[0].get('totalSpend') != null)
                ? (Decimal) totals[0].get('totalSpend')
                : 0;

            // Build formatted output
            Decimal top3Spend = 0;
            List<String> lines = new List<String>();
            lines.add('Top ' + topLocations.size() + ' Performing Locations:');
            lines.add('');

            Integer rank = 1;
            for (Account loc : topLocations) {
                Decimal spend = loc.Antech_Location_Annual_Spend__c != null ? loc.Antech_Location_Annual_Spend__c : 0;
                top3Spend += spend;

                String trainingStatus = loc.Antech_Training_Complete__c ? 'Training complete' : 'Training pending';
                String vetOSStatus    = loc.Antech_VetOS_Activated__c   ? 'VetOS active'      : 'VetOS inactive';
                String rolloutStatus  = String.isNotBlank(loc.Antech_Rollout_Status__c) ? loc.Antech_Rollout_Status__c : 'Unknown';

                lines.add(rank + '. ' + loc.Name);
                lines.add('   Annual Spend: ' + formatCurrency(spend));
                lines.add('   Status: ' + rolloutStatus + ' | ' + trainingStatus + ' | ' + vetOSStatus);
                lines.add('');
                rank++;
            }

            // Percentage of total
            if (totalSpend > 0) {
                Decimal pct = (top3Spend / totalSpend * 100).setScale(1);
                lines.add('These ' + topLocations.size() + ' locations represent ' + pct + '% of total contract value.');
            }

            output.formattedResult = String.join(lines, '\n');
            outputs.add(output);
        }

        return outputs;
    }

    private static String formatCurrency(Decimal amount) {
        if (amount == null) return '€0';
        return '€' + amount.setScale(0).format();
    }

    public class InputParameters {
        @InvocableVariable(
            required=true
            label='Parent Account ID'
            description='Salesforce ID of the parent account whose child locations will be ranked.'
        )
        public String parentAccountId;
    }

    public class OutputParameters {
        @InvocableVariable(
            label='Formatted Result'
            description='Top 3 child locations ranked by annual spend, with rollout status, training, VetOS flags, and contract value percentage.'
        )
        public String formattedResult;
    }
}
