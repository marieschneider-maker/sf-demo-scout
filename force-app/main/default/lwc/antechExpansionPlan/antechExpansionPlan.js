import { LightningElement, api, wire, track } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { NavigationMixin } from "lightning/navigation";
import { refreshApex } from "@salesforce/apex";
import getExpansionData from "@salesforce/apex/AntechExpansionPlanCtrl.getExpansionData";
import updateExpansionStage from "@salesforce/apex/AntechExpansionPlanCtrl.updateExpansionStage";
import getProducts from "@salesforce/apex/AntechUpsellCtrl.getProducts";
import createUpsellOpportunity from "@salesforce/apex/AntechUpsellCtrl.createUpsellOpportunity";

const STAGE_ORDER = ["Identified", "Contacted", "Proposal Sent", "Negotiation", "Won"];
const PRIORITY_CLASS = { High: "priority-high", Medium: "priority-medium", Low: "priority-low" };
const STATUS_CLASS = {
    Live: "status-live",
    "In Progress": "status-inprogress",
    Delayed: "status-delayed",
    Planned: "status-planned"
};

export default class AntechExpansionPlan extends NavigationMixin(LightningElement) {
    @api recordId;

    @track _activeTab = "prospects";
    _wiredResult;

    // Upsell modal state
    @track showUpsellModal  = false;
    @track _upsellAccountId   = null;
    @track _upsellAccountName = '';
    @track _upsellProducts    = [];
    @track _lineItems         = [];
    @track _oppName           = '';
    @track _stage             = 'Discovery';
    @track _closeDate         = '';
    @track _upsellSaving      = false;

    @wire(getExpansionData, { parentAccountId: "$recordId" })
    wiredData(result) {
        this._wiredResult = result;
    }

    @wire(getProducts)
    wiredProducts({ data }) {
        if (data) this._upsellProducts = data;
    }

    get isLoading() {
        return !this._wiredResult || (!this._wiredResult.data && !this._wiredResult.error);
    }

    get hasError() {
        return !!this._wiredResult?.error;
    }

    get data() {
        return this._wiredResult?.data;
    }

    get totalActiveSpendFormatted() {
        return this.data ? formatEur(this.data.totalActiveSpend) : "—";
    }

    get totalProspectPotentialFormatted() {
        return this.data ? formatEur(this.data.totalProspectPotential) : "—";
    }

    get prospectRows() {
        return (this.data?.prospectLocations || []).map(p => ({
            ...p,
            estimatedPotentialFormatted: formatEur(p.estimatedPotential),
            priorityClass: PRIORITY_CLASS[p.expansionPriority] || "priority-medium",
            stageIndex: STAGE_ORDER.indexOf(p.expansionStage),
            stageSteps: STAGE_ORDER.map((s, i) => ({
                label: s,
                key: s,
                active: s === p.expansionStage,
                done: STAGE_ORDER.indexOf(p.expansionStage) > i,
                stepClass: STAGE_ORDER.indexOf(p.expansionStage) > i
                    ? "stage-step stage-step_done"
                    : s === p.expansionStage
                        ? "stage-step stage-step_active"
                        : "stage-step"
            })),
            buttonLabel: p.hasOpenOpportunity ? "Opportunity Open" : "Create Opportunity",
            buttonDisabled: p.hasOpenOpportunity || this._saving,
            buttonVariant: "neutral",
            currentVendorLabel: p.currentVendor || "—",
            vetCountLabel: p.vetCount ? p.vetCount + " vets" : "—"
        }));
    }

    get activeRows() {
        return (this.data?.activeLocations || []).map(a => ({
            ...a,
            annualSpendFormatted: formatEur(a.annualSpend),
            statusClass: STATUS_CLASS[a.rolloutStatus] || "status-live",
            statusLabel: a.rolloutStatus || "—",
            trainingIcon: a.trainingComplete ? "utility:check" : "utility:close",
            trainingClass: a.trainingComplete ? "icon-ok" : "icon-warn",
            vetOSIcon: a.vetOSActivated ? "utility:check" : "utility:close",
            vetOSClass: a.vetOSActivated ? "icon-ok" : "icon-warn",
            flagsLabel: a.lowSampleFlags > 0 ? a.lowSampleFlags + " flags" : "—",
            flagsClass: a.lowSampleFlags > 0 ? "flags-warn" : "flags-ok"
        }));
    }

    get isProspectsTab() { return this._activeTab === "prospects"; }
    get isActiveTab()    { return this._activeTab === "active"; }
    get prospectsTabClass() { return this._activeTab === "prospects" ? "tab tab_active" : "tab"; }
    get activeTabClass()    { return this._activeTab === "active"    ? "tab tab_active" : "tab"; }

    // ── Upsell modal computed ────────────────────────────────────────────────

    get productOptions() {
        const added = new Set(this._lineItems.map(l => l.pbeId));
        return this._upsellProducts
            .filter(p => !added.has(p.pbeId))
            .map(p => ({ label: `${p.name} — €${p.unitPrice.toLocaleString()}`, value: p.pbeId }));
    }

    get lineItems()        { return this._lineItems; }
    get upsellTotal()      { return this._lineItems.reduce((s, l) => s + l.lineTotal, 0); }
    get upsellTotalLabel() { return `€${this.upsellTotal.toLocaleString()}`; }
    get oppName()          { return this._oppName; }
    get oppStage()         { return this._stage; }
    get oppClose()         { return this._closeDate; }
    get hasLines()         { return this._lineItems.length > 0; }
    get upsellSaving()     { return this._upsellSaving; }
    get canAddProduct()    { return this.productOptions.length > 0; }
    get upsellModalTitle() { return `Create Expansion Opportunity — ${this._upsellAccountName}`; }

    get stageOptions() {
        return [
            { label: 'Discovery',      value: 'Discovery' },
            { label: 'Qualification',  value: 'Qualification' },
            { label: 'Proposal/Quote', value: 'Proposal/Quote' },
            { label: 'Negotiation',    value: 'Negotiation' }
        ];
    }

    _makeLineItem(p, key) {
        return { key: String(key ?? Date.now()), pbeId: p.pbeId, name: p.name, unitPrice: p.unitPrice, qty: 1, lineTotal: p.unitPrice };
    }

    // ── Handlers ─────────────────────────────────────────────────────────────

    handleTabProspects() { this._activeTab = "prospects"; }
    handleTabActive()    { this._activeTab = "active"; }

    handleCreateOpportunity(evt) {
        this._upsellAccountId   = evt.currentTarget.dataset.id;
        this._upsellAccountName = evt.currentTarget.dataset.name;
        this._oppName           = `Expansion — ${this._upsellAccountName}`;
        this._stage             = 'Discovery';
        const closeDefault = new Date();
        closeDefault.setDate(closeDefault.getDate() + 60);
        this._closeDate = closeDefault.toISOString().slice(0, 10);
        this._lineItems = [];
        this.showUpsellModal = true;
    }

    handleAddProduct(evt) {
        const pbeId = evt.detail.value;
        if (!pbeId) return;
        const prod = this._upsellProducts.find(p => p.pbeId === pbeId);
        if (!prod) return;
        this._lineItems = [...this._lineItems, this._makeLineItem(prod, Date.now())];
        evt.target.value = '';
    }

    handleRemoveLine(evt) {
        const key = evt.currentTarget.dataset.key;
        this._lineItems = this._lineItems.filter(l => l.key !== key);
    }

    handleQtyChange(evt) {
        const key = evt.currentTarget.dataset.key;
        const qty = Math.max(1, parseInt(evt.target.value, 10) || 1);
        this._lineItems = this._lineItems.map(l =>
            l.key === key ? { ...l, qty, lineTotal: l.unitPrice * qty } : l
        );
    }

    handlePriceChange(evt) {
        const key = evt.currentTarget.dataset.key;
        const price = Math.max(0, parseFloat(evt.target.value) || 0);
        this._lineItems = this._lineItems.map(l =>
            l.key === key ? { ...l, unitPrice: price, lineTotal: price * l.qty } : l
        );
    }

    handleOppNameChange(evt)   { this._oppName   = evt.target.value; }
    handleStageChange(evt)     { this._stage     = evt.detail.value; }
    handleCloseDateChange(evt) { this._closeDate = evt.target.value; }

    handleUpsellCancel() {
        this.showUpsellModal = false;
    }

    handleUpsellConfirm() {
        if (!this.hasLines) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Add at least one product', variant: 'warning' }));
            return;
        }
        this._upsellSaving = true;
        const lines = this._lineItems.map(l => ({ pbeId: l.pbeId, qty: l.qty, unitPrice: l.unitPrice }));
        createUpsellOpportunity({
            accountId:     this._upsellAccountId,
            oppName:       this._oppName,
            stageName:     this._stage,
            closeDate:     this._closeDate,
            lineItemsJson: JSON.stringify(lines)
        })
        .then(oppId => {
            this._upsellSaving   = false;
            this.showUpsellModal = false;
            return updateExpansionStage({ accountId: this._upsellAccountId, stage: 'Contacted' })
                .then(() => refreshApex(this._wiredResult))
                .then(() => {
                    this.dispatchEvent(new ShowToastEvent({
                        title:   'Expansion opportunity created',
                        message: `${this._upsellAccountName} — stage advanced to Contacted.`,
                        variant: 'success'
                    }));
                    this[NavigationMixin.Navigate]({
                        type: 'standard__recordPage',
                        attributes: { recordId: oppId, actionName: 'view' }
                    });
                });
        })
        .catch(e => {
            this._upsellSaving = false;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Error',
                message: e?.body?.message || 'Could not create opportunity.',
                variant: 'error'
            }));
        });
    }

    handleNavigate(evt) {
        const id = evt.currentTarget.dataset.id;
        if (!id) return;
        this[NavigationMixin.Navigate]({
            type: "standard__recordPage",
            attributes: { recordId: id, actionName: "view" }
        });
    }
}

function formatEur(val) {
    if (val == null) return "—";
    return "€" + Number(val).toLocaleString("de-DE", { maximumFractionDigits: 0 });
}
