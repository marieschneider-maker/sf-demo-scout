import { LightningElement, api, wire } from "lwc";
import { getRecord, getFieldValue, updateRecord } from "lightning/uiRecordApi";
import SdoSalesAgentforceModal from "c/sdoSalesAgentforceModal";
import SdoSalesAgentforceModalPractice from "c/sdoSalesAgentforceModalPractice";
import SdoSalesAgentforceModalRoleplay from "c/sdoSalesAgentforceModalRoleplay";

import DIGITALCOACHCARD from "@salesforce/resourceUrl/digitalCoachCard";

// Fields to retrieve
import OPPORTUNITY_NAME_FIELD from '@salesforce/schema/Opportunity.Name';
import OPPORTUNITY_STAGE_FIELD from '@salesforce/schema/Opportunity.StageName';
// Opportunity fields we want to retrieve
const FIELDS = [OPPORTUNITY_NAME_FIELD, OPPORTUNITY_STAGE_FIELD];

import {nanoId} from 'c/xdoToolCommonJs'
import XdoToolTrackingEventHandlerBase from 'c/xdoToolTrackingEventHandlerBase';

export default class SdoSalesAgentforceCoach extends XdoToolTrackingEventHandlerBase {
    COMPONENT_NAME = 'SdoSalesAgentforceCoach';
	HANDLER_REGISTRATION_DELAY = 100;
	VERSION = 'v1';
	NANOID = nanoId();

    einsteinCoachCard = DIGITALCOACHCARD;
    title = 'Sales Coach Agent';
    description = 'Get guidance from your Sales Coach agent on how to move this opportunity to the next stage.';

    @api recordId;
    // Wire the opportunity data
    @wire(getRecord, { recordId: '$recordId', fields: FIELDS })
    opportunity;


    get name() {
        return this.opportunity.data ? this.opportunity.data.fields.Name.value : '';
    }

    get stageName() {
        return this.opportunity.data ? this.opportunity.data.fields.StageName.value : '';
    }

    get dynamicTitle() {
        this.updateContent();
        return this.title;
    }

    get dynamicDescription() {
        this.updateContent();
        return this.description;
    }

    connectedCallback() {
		this.componentName = this.COMPONENT_NAME;
		super.connectedCallback();
    }

    renderedCallback() {
		if (!this.hasRendered) {
			window.setTimeout(this.registerTrackingHandlers.bind(this), this.HANDLER_REGISTRATION_DELAY);
			this.hasRendered = true;
		}

        console.log('>>>>> Agentforce Coach Simulator Rendered');
    }

    // Method to update title and description based on StageName
    updateContent() {
        const stage = this.stageName;
        switch (stage) {
            case 'Qualification':
                this.title = "Review Your Knowledge of the Opportunity";
                this.description = "Present what you've uncovered during qualification and get feedback on how you might better describe the customer's needs, budget, authority, or timing.";
                break;
            case 'Discovery':
                this.title = "Practice Your Pitch";
                this.description = "Practice with your Sales Coach agent and receive feedback to help ensure that your pitch resonates with prospective buyers.";
                break;
            case 'Proposal/Quote':
                this.title = "Role Play With Your Coach";
                this.description = "Gain confidence and ensure a more polished proposal or pricing delivery by practicing it in a role-play session with your Sales Coach agent.";
                break;
            case 'Negotiation':
                this.title = "Sharpen Your Negotiation Skills";
                this.description = "Don't go into a negotiation unprepared! Try running some role-play simulations beforehand to increase your chances of success.";
                break;
            default:
                this.title = 'Sales Coach Agent';
                this.description = 'Get guidance from your Sales Coach agent on how to move this opportunity to the next stage.';
                break;
        }
    }

    async openPracticeModal() {
        const stage = this.stageName;
        switch (stage) {
            case 'Qualification':
                const qualResult = await SdoSalesAgentforceModalPractice.open({
                    size: 'medium',
                    description: 'Opening Practice Modal',
                    content: 'Passed into content api',
                    recordId: this.recordId
                }).then((qualResult) => {
                    console.log(qualResult);
                });
                break;
            case 'Discovery':
                const needsResult = await SdoSalesAgentforceModalPractice.open({
                    size: 'medium',
                    description: 'Opening Practice Modal',
                    content: 'Passed into content api',
                    recordId: this.recordId
                }).then((needsResult) => {
                    console.log(needsResult);
                });
                break;
            case 'Proposal/Quote':
                const proposalResult = await SdoSalesAgentforceModalRoleplay.open({
                    size: 'medium',
                    description: 'Opening Practice Modal',
                    content: 'Passed into content api',
                    recordId: this.recordId,
                    stageName: stage
                }).then((proposalResult) => {
                    console.log(proposalResult);
                });
                break;
            case 'Negotiation':
                const negotiationResult = await SdoSalesAgentforceModalRoleplay.open({
                    size: 'medium',
                    description: 'Opening Practice Modal',
                    content: 'Passed into content api',
                    recordId: this.recordId,
                    stageName: stage
                }).then((negotiationResult) => {
                    console.log(negotiationResult);
                });
                break;
            default:
                const result = await SdoSalesAgentforceModal.open({
                    size: 'medium',
                    description: 'Opening Practice Modal',
                    content: 'Passed into content api',
                    recordId: this.recordId,
                    stageName: stage
                }).then((result) => {
                    console.log(result);
                });
                break;
        }
    }

}