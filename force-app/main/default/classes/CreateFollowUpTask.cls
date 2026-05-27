public with sharing class CreateFollowUpTask {

    public class Input {
        @InvocableVariable(required=true description='The Salesforce Account ID the task is for')
        public String accountId;

        @InvocableVariable(required=true description='The task subject or title describing what needs to be done')
        public String subject;

        @InvocableVariable(required=false description='Detailed description of the follow-up action')
        public String description;

        @InvocableVariable(required=false description='Due date in YYYY-MM-DD format. Defaults to 7 days from now.')
        public String dueDate;

        @InvocableVariable(required=false description='Priority level: High, Normal, or Low. Defaults to Normal.')
        public String priority;
    }

    public class Output {
        @InvocableVariable(description='The ID of the created Task record')
        public String taskId;

        @InvocableVariable(description='Confirmation message with task details')
        public String resultMessage;
    }

    @InvocableMethod(
        label='Create Follow-Up Task'
        description='Creates a follow-up Task linked to an Account. Used by the Visit Report agent when the rep mentions action items or follow-ups needed after a visit.'
    )
    public static List<Output> execute(List<Input> inputs) {
        List<Output> results = new List<Output>();
        for (Input inp : inputs) {
            Output out = new Output();
            try {
                Date activityDate = String.isNotBlank(inp.dueDate)
                    ? Date.valueOf(inp.dueDate)
                    : Date.today().addDays(7);

                String taskPriority = String.isNotBlank(inp.priority) ? inp.priority : 'Normal';

                Task t = new Task(
                    Subject = inp.subject,
                    Description = inp.description,
                    ActivityDate = activityDate,
                    Priority = taskPriority,
                    WhatId = inp.accountId,
                    OwnerId = UserInfo.getUserId(),
                    Status = 'Not Started'
                );
                insert t;

                out.taskId = t.Id;
                out.resultMessage = 'Follow-up task created: "' + inp.subject + '" due ' + activityDate.format() + '.';
            } catch (Exception e) {
                out.resultMessage = 'Error creating follow-up task: ' + e.getMessage();
            }
            results.add(out);
        }
        return results;
    }
}