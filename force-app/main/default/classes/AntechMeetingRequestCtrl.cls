public with sharing class AntechMeetingRequestCtrl {

    public class EmailDraft {
        @AuraEnabled public String contactId;
        @AuraEnabled public String contactName;
        @AuraEnabled public String contactEmail;
        @AuraEnabled public String accountName;
        @AuraEnabled public String subject;
        @AuraEnabled public String body;
    }

    @AuraEnabled(cacheable=true)
    public static EmailDraft getEmailDraft(Id accountId) {
        Account acc = [
            SELECT Id, Name, BillingCity,
                   Antech_Installed_Equipment__c,
                   Antech_Equipment_Age_Years__c,
                   Antech_White_Space_Score__c,
                   Antech_Renewal_Status__c,
                   Antech_Revenue_Potential__c,
                   Antech_Contract_Expiry_Date__c,
                   Antech_VetOS_Status__c,
                   Antech_Total_Annual_Spend__c
            FROM Account
            WHERE Id = :accountId
            LIMIT 1
        ];

        List<Contact> contacts = [
            SELECT Id, FirstName, LastName, Title, Email
            FROM Contact
            WHERE AccountId = :accountId
              AND Email != null
            ORDER BY CreatedDate ASC
            LIMIT 1
        ];

        EmailDraft draft = new EmailDraft();
        draft.accountName = acc.Name;

        if (!contacts.isEmpty()) {
            Contact c = contacts[0];
            draft.contactId    = c.Id;
            draft.contactName  = (c.FirstName != null ? c.FirstName + ' ' : '') + c.LastName;
            draft.contactEmail = c.Email;
        }

        draft.subject = 'Let\'s connect — diagnostic solutions for ' + acc.Name;
        draft.body    = buildBody(acc, draft.contactName);
        return draft;
    }

    @AuraEnabled
    public static void sendMeetingEmail(Id accountId, String subject, String body) {
        List<Contact> contacts = [
            SELECT Id, Email
            FROM Contact
            WHERE AccountId = :accountId
              AND Email != null
            ORDER BY CreatedDate ASC
            LIMIT 1
        ];
        if (contacts.isEmpty() || String.isBlank(contacts[0].Email)) {
            throw new AuraHandledException('No contact with an email address found for this account.');
        }
        Messaging.SingleEmailMessage email = new Messaging.SingleEmailMessage();
        email.setToAddresses(new List<String>{ contacts[0].Email });
        email.setSubject(subject);
        email.setPlainTextBody(body);
        email.setSaveAsActivity(true);
        email.setTargetObjectId(contacts[0].Id);
        email.setWhatId(accountId);
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ email });
    }

    private static String buildBody(Account acc, String contactName) {
        String greeting = String.isNotBlank(contactName)
            ? 'Dear ' + contactName + ','
            : 'Dear Sir or Madam,';

        List<String> lines = new List<String>();
        lines.add(greeting);
        lines.add('');
        lines.add('I hope this message finds you well. I\'d like to schedule a short conversation to discuss how we can help ' + acc.Name + ' get even more from your Antech partnership — specifically around some upsell and cross-sell opportunities I\'ve identified for your practice.');
        lines.add('');
        lines.add('Here\'s why I think the timing is right:');
        lines.add('');

        if (acc.Antech_Equipment_Age_Years__c != null && acc.Antech_Equipment_Age_Years__c >= 7) {
            Integer age = Integer.valueOf(acc.Antech_Equipment_Age_Years__c);
            lines.add('• Your diagnostic equipment has been running for ' + age + ' years. The current generation delivers faster throughput, higher accuracy, and a lower per-test cost — a direct improvement to your practice\'s revenue and workflow efficiency.');
        }

        if (acc.Antech_White_Space_Score__c != null && acc.Antech_White_Space_Score__c >= 50) {
            lines.add('• Based on your current product usage, I\'ve identified gaps in imaging and connected diagnostics where Antech can add immediate value — without disrupting your existing setup.');
        }

        if (acc.Antech_Revenue_Potential__c != null && acc.Antech_Revenue_Potential__c > 0) {
            String potential = '€' + acc.Antech_Revenue_Potential__c.setScale(0).format();
            lines.add('• We estimate an additional annual value of ' + potential + ' available to your practice through the right combination of equipment and services.');
        }

        if (acc.Antech_Renewal_Status__c == 'Expiring Soon' || acc.Antech_Renewal_Status__c == 'At Risk') {
            String expiryStr = acc.Antech_Contract_Expiry_Date__c != null
                ? ' on ' + acc.Antech_Contract_Expiry_Date__c.format() : '';
            lines.add('• Your current service agreement is coming up for renewal' + expiryStr + '. A short conversation now ensures continuity and lets us tailor the next term to your growth plans.');
        }

        if (acc.Antech_VetOS_Status__c != null && acc.Antech_VetOS_Status__c != 'Active') {
            lines.add('• VetConnect PLUS and VetOS are now fully integrated — giving you real-time result visibility, automated reporting, and seamless PIMS connectivity. I\'d love to show you what this looks like in practice.');
        }

        lines.add('');
        lines.add('I\'d suggest a 30-minute call at a time that suits you. You can book directly using the link below — no back-and-forth needed:');
        lines.add('');
        lines.add('👉 Book a time directly: https://calendly.com/antech-diagnostics/discovery-call');
        lines.add('');
        lines.add('Or simply reply to this email and I\'ll get something in the diary right away.');
        lines.add('');
        lines.add('Looking forward to speaking with you.');
        lines.add('');
        lines.add('Best regards,');
        lines.add('Anto');
        lines.add('Antech | Field Sales Representative, Munich');

        return String.join(lines, '\n');
    }
}
