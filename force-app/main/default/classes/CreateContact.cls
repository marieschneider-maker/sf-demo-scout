public with sharing class CreateContact {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID to link the contact to')
        public String accountId;

        @InvocableVariable(required=true description='Contact first name')
        public String firstName;

        @InvocableVariable(required=true description='Contact last name')
        public String lastName;

        @InvocableVariable(required=false description='Job title or role of the contact')
        public String title;

        @InvocableVariable(required=false description='Email address')
        public String email;

        @InvocableVariable(required=false description='Phone number')
        public String phone;
    }

    public class Output {
        @InvocableVariable(description='The ID of the Contact record (new or existing)')
        public String contactId;

        @InvocableVariable(description='Confirmation message with contact details')
        public String resultMessage;

        @InvocableVariable(description='True if a contact with the same name already exists on this account')
        public Boolean isDuplicate;
    }

    @InvocableMethod(
        label='Create Contact'
        description='Creates a new Contact record linked to an Account. Includes duplicate checking by name. Used by the Visit Report agent when the rep mentions meeting a new person at the customer site.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                List<Contact> existing = [
                    SELECT Id, FirstName, LastName
                    FROM Contact
                    WHERE AccountId = :inp.accountId
                      AND FirstName = :inp.firstName
                      AND LastName = :inp.lastName
                    LIMIT 1
                ];

                if (!existing.isEmpty()) {
                    out.contactId = existing[0].Id;
                    out.isDuplicate = true;
                    out.resultMessage = 'Contact ' + inp.firstName + ' ' + inp.lastName + ' already exists on this account (Id: ' + existing[0].Id + ').';
                } else {
                    Contact c = new Contact(
                        AccountId = inp.accountId,
                        FirstName = inp.firstName,
                        LastName = inp.lastName,
                        Title = inp.title,
                        Email = inp.email,
                        Phone = inp.phone
                    );
                    insert c;

                    out.contactId = c.Id;
                    out.isDuplicate = false;
                    out.resultMessage = 'Contact ' + inp.firstName + ' ' + inp.lastName + ' created successfully (Id: ' + c.Id + ').';
                }
            } catch (Exception e) {
                out.isDuplicate = false;
                out.resultMessage = 'Error creating contact: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}