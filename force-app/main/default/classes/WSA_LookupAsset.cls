public with sharing class WSA_LookupAsset {

    @InvocableMethod(
        label='Look Up Asset by Account or Serial Number'
        description='Queries Asset records by account name fragment or serial number. Returns device details including health score, warranty status, performance status, and IoT summary for the audiologist visit report.'
    )
    public static List<OutputParameters> execute(List<InputParameters> inputs) {
        List<OutputParameters> outputs = new List<OutputParameters>();
        for (InputParameters input : inputs) {
            OutputParameters output = new OutputParameters();
            String term = '%' + input.searchTerm + '%';
            List<Asset> assets = Database.query(
                'SELECT Id, Name, SerialNumber, Status, HealthScore, ' +
                'Entitlement_Status__c, SDO_Service_Perform_Status__c, ' +
                'PurchaseDate, Description, Account.Name, Contact.Name ' +
                'FROM Asset ' +
                'WHERE (Account.Name LIKE :term OR SerialNumber LIKE :term) ' +
                'LIMIT 1'
            );
            if (!assets.isEmpty()) {
                Asset a = assets[0];
                output.assetId          = a.Id;
                output.assetName        = a.Name;
                output.serialNumber     = a.SerialNumber;
                output.status           = a.Status;
                output.healthScore      = (Decimal) a.get('HealthScore');
                output.warrantyStatus   = (String)  a.get('Entitlement_Status__c');
                output.performanceStatus = (String) a.get('SDO_Service_Perform_Status__c');
                output.purchaseDate     = a.PurchaseDate != null ? String.valueOf(a.PurchaseDate) : null;
                output.iotSummary       = a.Description;
                output.accountName      = a.Account != null ? a.Account.Name : null;
                output.contactName      = a.Contact  != null ? a.Contact.Name  : null;
                output.accountId        = a.AccountId;
                output.contactId        = a.ContactId;
            }
            outputs.add(output);
        }
        return outputs;
    }

    public class InputParameters {
        @InvocableVariable(
            required=true
            label='Search Term'
            description='Account name fragment or serial number to search for. The agent passes the value mentioned by the audiologist in the conversation.'
        )
        public String searchTerm;
    }

    public class OutputParameters {
        @InvocableVariable(label='Asset Id'           description='Salesforce Id of the matched Asset record.')
        public String assetId;

        @InvocableVariable(label='Asset Name'         description='Device model name (e.g. Widex Moment Sheer 440).')
        public String assetName;

        @InvocableVariable(label='Serial Number'      description='Manufacturer serial number of the device.')
        public String serialNumber;

        @InvocableVariable(label='Status'             description='Current asset lifecycle status (Active, Installed, etc.).')
        public String status;

        @InvocableVariable(label='Health Score'       description='Numeric health score from 0-100 representing device condition.')
        public Decimal healthScore;

        @InvocableVariable(label='Warranty Status'    description='Entitlement / warranty coverage status of the device.')
        public String warrantyStatus;

        @InvocableVariable(label='Performance Status' description='IoT-derived performance status flag for the device.')
        public String performanceStatus;

        @InvocableVariable(label='Purchase Date'      description='Date the device was originally purchased (ISO string).')
        public String purchaseDate;

        @InvocableVariable(label='IoT Summary'        description='Device description / IoT telemetry summary stored on the Asset.')
        public String iotSummary;

        @InvocableVariable(label='Account Name'       description='Name of the audiologist practice that owns the device.')
        public String accountName;

        @InvocableVariable(label='Contact Name'       description='Primary contact name associated with the Asset.')
        public String contactName;

        @InvocableVariable(label='Account Id'         description='Salesforce Id of the Account linked to this Asset. Used for return order creation.')
        public String accountId;

        @InvocableVariable(label='Contact Id'         description='Salesforce Id of the Contact linked to this Asset. Used for case creation.')
        public String contactId;
    }
}
