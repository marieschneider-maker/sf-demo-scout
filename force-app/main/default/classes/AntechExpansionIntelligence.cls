public with sharing class AntechExpansionIntelligence {

    @InvocableMethod(
        label='Get Expansion Intelligence'
        description='Returns a structured expansion plan summary for a parent account: active locations, prospect locations ranked by priority, estimated total addressable potential, and recommended next actions with strategic advice and source citations.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();

        for (Input inp : inputs) {
            Output out = new Output();

            if (String.isBlank(inp.parentAccountId)) {
                out.summary = 'Error: parentAccountId is required.';
                results.add(out);
                continue;
            }

            List<Account> children = [
                SELECT Id, Name, Antech_Location_Type__c, Antech_Rollout_Status__c,
                       Antech_Location_Annual_Spend__c, Antech_Training_Complete__c,
                       Antech_VetOS_Activated__c, Antech_Expansion_Priority__c,
                       Antech_Expansion_Stage__c, Antech_Estimated_Annual_Potential__c,
                       Antech_Current_Vendor__c, Antech_Vet_Count__c, BillingCity
                FROM Account
                WHERE ParentId = :inp.parentAccountId
                ORDER BY Antech_Expansion_Priority__c ASC NULLS LAST,
                         Antech_Estimated_Annual_Potential__c DESC NULLS LAST
            ];

            Account parent = [SELECT Name FROM Account WHERE Id = :inp.parentAccountId LIMIT 1];

            List<Account> active    = new List<Account>();
            List<Account> prospects = new List<Account>();
            Decimal totalSpend     = 0;
            Decimal totalPotential = 0;

            for (Account a : children) {
                if (a.Antech_Location_Type__c == 'Prospect') {
                    prospects.add(a);
                    if (a.Antech_Estimated_Annual_Potential__c != null)
                        totalPotential += a.Antech_Estimated_Annual_Potential__c;
                } else {
                    active.add(a);
                    if (a.Antech_Location_Annual_Spend__c != null)
                        totalSpend += a.Antech_Location_Annual_Spend__c;
                }
            }

            List<String> lines = new List<String>();

            // Headline
            lines.add('📊 VetGroup Süd — Expansion Snapshot');
            lines.add('');
            lines.add(active.size() + ' active locations · ' + formatEur(totalSpend) + '/yr revenue · '
                + prospects.size() + ' prospects · ' + formatEur(totalPotential) + '/yr untapped potential');
            lines.add('');

            if (!prospects.isEmpty()) {
                lines.add('🎯 Prospects');
                lines.add('');

                for (Account p : prospects) {
                    String stage  = String.isNotBlank(p.Antech_Expansion_Stage__c) ? p.Antech_Expansion_Stage__c : 'Identified';
                    String vendor = String.isNotBlank(p.Antech_Current_Vendor__c)  ? p.Antech_Current_Vendor__c  : 'No contract';
                    String pot    = p.Antech_Estimated_Annual_Potential__c != null ? formatEur(p.Antech_Estimated_Annual_Potential__c) + '/yr' : 'TBD';
                    String prio   = String.isNotBlank(p.Antech_Expansion_Priority__c) ? p.Antech_Expansion_Priority__c : 'Medium';
                    Integer vets  = p.Antech_Vet_Count__c != null ? p.Antech_Vet_Count__c.intValue() : 0;
                    String prioIcon = prio == 'High' ? '🔴' : prio == 'Medium' ? '🟡' : '🟢';

                    lines.add(prioIcon + ' ' + p.Name);
                    lines.add('   ' + pot + ' · ' + vets + ' vets · ' + vendor + ' · Stage: ' + stage);
                    lines.add('   → ' + getShortAdvice(vendor, stage, p.Name));
                    lines.add('');
                }

                // Critical next steps — top 3 only
                lines.add('⚡ Critical Next Steps');
                lines.add('');
                Integer step = 1;
                for (Account p : prospects) {
                    if (step > 3) break;
                    String stage  = String.isNotBlank(p.Antech_Expansion_Stage__c) ? p.Antech_Expansion_Stage__c : 'Identified';
                    String vendor = String.isNotBlank(p.Antech_Current_Vendor__c)  ? p.Antech_Current_Vendor__c  : 'No contract';
                    lines.add(step + '. ' + getNextStep(p.Name, stage, vendor));
                    step++;
                }
                lines.add('');
                lines.add('Sources: vetgroup-sued.de/standorte [1] · Salesforce Knowledge AN-COMP-2024-07 [2] · bundestieraerztekammer.de/statistik [3]');
            } else {
                lines.add('No prospect locations identified. Add child accounts as Prospects to begin tracking.');
            }

            out.summary = String.join(lines, '\n');
            results.add(out);
        }

        return results;
    }

    private static String getShortAdvice(String vendor, String stage, String name) {
        if (vendor == 'No contract' || vendor == 'None' || vendor == 'Unknown') {
            if (name != null && name.contains('Regensburg')) {
                return 'Greenfield — newly opened location, no incumbent. First-mover advantage. Offer onboarding incentive tied to group master agreement. [1]';
            }
            return 'Greenfield — no incumbent. Use group master agreement to fast-track contract. No procurement cycle needed. [1]';
        } else if (vendor != null && vendor.containsIgnoreCase('IDEXX')) {
            return 'Displace IDEXX — lead with group rebate structure IDEXX can\'t match at location level. Check auto-renewal window. [2]';
        } else if (vendor != null && vendor.containsIgnoreCase('Heska')) {
            return 'Displace Heska — Heska lacks send-in lab integration. Demo VetOS + Catalyst One workflow vs. Heska standalone. [2]';
        } else {
            return 'Incumbent: ' + vendor + '. Anchor switch on group master agreement — no separate procurement needed. [1]';
        }
    }

    private static String getNextStep(String name, String stage, String vendor) {
        if (stage == 'Identified') {
            return 'Create expansion opportunity for ' + name + ' and schedule discovery call this week — greenfield window is open. [1]';
        } else if (stage == 'Contacted') {
            if (vendor != null && vendor.containsIgnoreCase('IDEXX')) {
                return 'Send proposal to ' + name + ' — request IDEXX contract expiry date to time the offer correctly. [2]';
            } else if (vendor != null && vendor.containsIgnoreCase('Heska')) {
                return 'Send Catalyst One + VetOS demo recording to ' + name + ' contact, follow up within 5 days. [2]';
            }
            return 'Send group-terms proposal to ' + name + ' — reference Bogenhausen as live reference location. [1]';
        } else if (stage == 'Proposal Sent') {
            return 'Follow up on open proposal at ' + name + ' — offer 30-min Q&A call with location manager. [3]';
        } else {
            return 'Advance ' + name + ' from ' + stage + ' — escalate to group account manager if no response in 5 days. [3]';
        }
    }

    private static String formatEur(Decimal amount) {
        if (amount == null) return '€0';
        return '€' + amount.setScale(0).format();
    }

    public class Input {
        @InvocableVariable(
            required=true
            label='Parent Account ID'
            description='Salesforce ID of the parent account (e.g. VetGroup Süd GmbH).'
        )
        public String parentAccountId;
    }

    public class Output {
        @InvocableVariable(
            label='Expansion Summary'
            description='Structured expansion intelligence: active locations, ranked prospects, total potential, per-location strategy, and recommended next action with source citations.'
        )
        public String summary;
    }
}
