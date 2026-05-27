public with sharing class CreateVisitEvent {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID the visit is for')
        public String accountId;

        @InvocableVariable(required=false description='Date of the visit in YYYY-MM-DD format. Defaults to today if not provided.')
        public String visitDate;

        @InvocableVariable(required=false description='Summary of what was discussed during the visit')
        public String visitSummary;

        @InvocableVariable(required=false description='Duration of the visit in minutes. Defaults to 60.')
        public Integer durationMinutes;
    }

    public class Output {
        @InvocableVariable(description='The ID of the created Event record')
        public String eventId;

        @InvocableVariable(description='Confirmation message with event details')
        public String resultMessage;
    }

    @InvocableMethod(
        label='Create Visit Event'
        description='Creates an Event record to log a sales visit to a customer. Links the event to the Account. Used by the Visit Report agent to create an official visit log entry.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                Account acc = [SELECT Id, Name FROM Account WHERE Id = :inp.accountId LIMIT 1];

                Date visitDay = String.isNotBlank(inp.visitDate) ? Date.valueOf(inp.visitDate) : Date.today();
                Integer duration = (inp.durationMinutes != null && inp.durationMinutes > 0) ? inp.durationMinutes : 60;

                DateTime startDT = DateTime.newInstance(visitDay, Time.newInstance(9, 0, 0, 0));
                DateTime endDT = startDT.addMinutes(duration);

                Event ev = new Event(
                    Subject = 'Visit Report — ' + acc.Name,
                    StartDateTime = startDT,
                    EndDateTime = endDT,
                    Description = inp.visitSummary,
                    WhatId = inp.accountId
                );
                insert ev;

                out.eventId = ev.Id;
                out.resultMessage = 'Visit event created for ' + acc.Name + ' on ' + visitDay.format() + ' (' + duration + ' min).';
            } catch (Exception e) {
                out.resultMessage = 'Error creating visit event: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}