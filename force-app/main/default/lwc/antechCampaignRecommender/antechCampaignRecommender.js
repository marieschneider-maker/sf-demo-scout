import { LightningElement, api, wire, track } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { refreshApex } from "@salesforce/apex";
import getCampaignData from "@salesforce/apex/AntechCampaignRecommenderCtrl.getCampaignData";
import addToCampaign from "@salesforce/apex/AntechCampaignRecommenderCtrl.addToCampaign";

const TYPE_BADGE = {
    Webinar:         "badge-webinar",
    Event:           "badge-event",
    Email:           "badge-email",
    "Direct Mail":   "badge-direct",
    "Social Media":  "badge-social",
    "Web Marketing": "badge-web",
};

const TYPE_ICON = {
    Webinar:         "utility:video",
    Event:           "utility:event",
    Email:           "utility:email",
    "Direct Mail":   "utility:contract",
    "Social Media":  "utility:socialshare",
    "Web Marketing": "utility:world",
};

export default class AntechCampaignRecommender extends LightningElement {
    @api recordId;

    @track _addedIds      = new Set();
    @track showModal      = false;
    @track _activeCampaign = null;
    @track _selectedContactId = null;
    @track _saving        = false;
    @track contactSearch  = "";

    _wiredResult;

    @wire(getCampaignData, { opportunityId: "$recordId" })
    wiredData(result) {
        this._wiredResult = result;
    }

    get isLoading() {
        return !this._wiredResult || (!this._wiredResult.data && !this._wiredResult.error);
    }

    get hasError() {
        return !!this._wiredResult?.error;
    }

    get isEmpty() {
        return !this.isLoading && !this.hasError && this._wiredResult?.data?.recommendations?.length === 0;
    }

    get contacts() {
        return (this._wiredResult?.data?.contacts || []).map(c => ({
            ...c,
            initials: c.name.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase()
        }));
    }

    get hasContacts() {
        return this.contacts.length > 0;
    }

    get campaignRows() {
        return (this._wiredResult?.data?.recommendations || []).map(c => ({
            ...c,
            badgeClass:    TYPE_BADGE[c.type] || "badge-default",
            icon:          TYPE_ICON[c.type] || "utility:campaign",
            scoreClass:    c.matchScore >= 80 ? "score score_high" : c.matchScore >= 60 ? "score score_medium" : "score score_low",
            buttonLabel:   this._addedIds.has(c.id) ? "Added" : c.alreadyMember ? "Member" : "Add to Campaign",
            buttonDisabled: this._addedIds.has(c.id) || c.alreadyMember || this._saving,
            buttonVariant: "neutral"
        }));
    }

    get filteredContacts() {
        const term = (this.contactSearch || "").toLowerCase().trim();
        const all  = (this._wiredResult?.data?.allContacts || []).map(c => ({
            ...c,
            initials: c.name.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase(),
            rowClass: this._selectedContactId === c.id
                ? "contact-select-row contact-select-row_selected"
                : "contact-select-row"
        }));
        if (!term) return all;
        return all.filter(c => c.name.toLowerCase().includes(term) || (c.role || "").toLowerCase().includes(term));
    }

    get noContactsFound() {
        return this.filteredContacts.length === 0;
    }

    get modalTitle() {
        return this._activeCampaign ? `Add to Campaign — ${this._activeCampaign.name}` : "";
    }

    get modalCampaignName() {
        return this._activeCampaign ? this._activeCampaign.name : "";
    }

    get confirmDisabled() {
        return !this._selectedContactId || this._saving;
    }

    handleAddClick(evt) {
        const campaignId = evt.currentTarget.dataset.campaignId;
        this._activeCampaign = (this._wiredResult?.data?.recommendations || []).find(c => c.id === campaignId);
        // Pre-select first OCR contact if only one
        const ocrs = (this._wiredResult?.data?.contacts || []);
        this._selectedContactId = ocrs.length === 1 ? ocrs[0].id : null;
        this.contactSearch = "";
        this.showModal = true;
    }

    handleSearchChange(evt) {
        this.contactSearch = evt.target.value;
    }

    handleContactSelect(evt) {
        this._selectedContactId = evt.currentTarget.dataset.contactId;
    }

    async handleModalConfirm() {
        if (!this._selectedContactId || !this._activeCampaign) return;
        this._saving = true;
        const allContacts = this._wiredResult?.data?.allContacts || [];
        const contactName = allContacts.find(c => c.id === this._selectedContactId)?.name;
        try {
            await addToCampaign({ contactId: this._selectedContactId, campaignId: this._activeCampaign.id });
            this._addedIds = new Set([...this._addedIds, this._activeCampaign.id]);
            this.showModal = false;
            this.dispatchEvent(new ShowToastEvent({
                title:   "Added to campaign",
                message: `${contactName} added to "${this._activeCampaign.name}"`,
                variant: "success"
            }));
            await refreshApex(this._wiredResult);
        } catch (e) {
            this.dispatchEvent(new ShowToastEvent({
                title:   "Error",
                message: e?.body?.message || "Could not add to campaign.",
                variant: "error"
            }));
        } finally {
            this._saving             = false;
            this._activeCampaign     = null;
            this._selectedContactId  = null;
        }
    }

    handleModalCancel() {
        this.showModal          = false;
        this._activeCampaign    = null;
        this._selectedContactId = null;
        this.contactSearch      = "";
    }
}
