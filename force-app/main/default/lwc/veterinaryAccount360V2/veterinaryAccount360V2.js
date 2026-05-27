import { LightningElement, api, track, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { NavigationMixin } from "lightning/navigation";
import scheduleVisitOnDate from "@salesforce/apex/AntechVisitPlannerCtrl.scheduleVisitOnDate";
import getProducts from "@salesforce/apex/AntechUpsellCtrl.getProducts";
import createUpsellOpportunity from "@salesforce/apex/AntechUpsellCtrl.createUpsellOpportunity";

const MERTEL_ID = "001J900000NyXwQIAV";
const ANDERSEN_ID = "001J900000K1RT9IAN";

const DATA = {
    mertel: {
        practiceName: "Mobile Veterinarian Practice Andreas Mertel",
        contactName: "Andreas Mertel",
        specialization: "Small Animal Medicine (mobile)",
        practiceSize: "1 Vet, solo practice",
        location: "München, Germany",
        engagementScore: 75,
        customerSince: "Mar 2016",
        lifetimeValue: 38000,
        daysSinceLastOrder: 239,
        segment: "High Potential",
        preferredChannel: "Email",
        hasMarketingConsent: true,
        reactivationSignal: "Re-engaged via Webinar — first activity in 8 months",
        whiteSpaceScore: 75,
        actions: [
            {
                id: "a1",
                label: "Create Upsell Opportunity",
                variant: "neutral",
                icon: "utility:opportunity",
                modalTitle: "Upsell Opportunity — Andreas Mertel",
                modalBody: "Recommended based on device age (10 years) and reactivation signal.\n\nProducts:\n• DR X-Ray System — €14,500\n• VetConnect PLUS Subscription — €3,900/yr\n\nTotal: €18,400 | Stage: Discovery | Close Date: Jul 2026",
                confirmLabel: "Create Opportunity",
                toastTitle: "Opportunity created",
                toastMessage: "Andreas Mertel — DR X-Ray System + VetConnect PLUS — €18,400",
                linkId: "006J900000AVdR6IAL"
            },
            {
                id: "a2",
                label: "Schedule Visit",
                variant: "neutral",
                icon: "utility:event",
                modalTitle: "Schedule Visit — Andreas Mertel",
                modalBody: "Choose a date and time below. A 30-minute Visit event will be created and added to your route in the Sales Home.",
                confirmLabel: "Add to Today's Route",
                toastTitle: "Visit scheduled",
                toastMessage: "Andreas Mertel added to today's route."
            }
        ],
        products: [
            { id: "p1", name: "Antech Catalyst One", category: "Lab Diagnostics", purchaseDate: "Mar 2016", serial: "CAT-2016-03821" },
            { id: "p2", name: "Consumables Subscription", category: "Consumables", purchaseDate: "Mar 2016", serial: "ongoing" }
        ],
        productCategories: [
            { id: "cat1", name: "Lab Diagnostics", owned: true, note: "" },
            { id: "cat2", name: "Consumables", owned: true, note: "" },
            { id: "cat3", name: "Imaging", owned: false, note: "DR X-Ray System recommended" },
            { id: "cat4", name: "Software", owned: false, note: "VetConnect PLUS, VetOS" },
            { id: "cat5", name: "Service Contracts", owned: false, note: "Expired 2021" }
        ],
        contracts: [
            { id: "c1", name: "Consumables Framework", status: "Active", renewalDate: "Mar 2027", daysToRenewal: 294, annualValue: 3800, progressPercent: 20 }
        ],
        academy: {
            totalCredits: 12,
            seminarsAttended: 2,
            certificationsEarned: 0,
            recentSeminars: [
                { id: "s1", name: "Modern Lab Diagnostics", date: "Apr 2026", credits: 8 },
                { id: "s2", name: "Small Animal Fundamentals", date: "Jun 2023", credits: 4 }
            ]
        },
        resetContract: {
            year: 2026,
            soll: 1000,
            istYTD: 558,
            istRatio: 56,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [102, 108, 115, 111, 122, null, null, null, null, null, null, null]
        },
        timeline: [
            { id: "t1", date: "May 8", type: "lab", source: "Lab Services", description: "3 blood profiles submitted", detail: "Routine small animal — Catalyst One (on-site processing)" },
            { id: "t2", date: "Apr 28", type: "marketing", source: "Marketing Cloud", description: "Attended webinar: Modern Lab Diagnostics", detail: "First marketing interaction in 8 months. Watched full session." },
            { id: "t3", date: "Apr 22", type: "lab", source: "Lab Services", description: "2 blood profiles submitted", detail: "Pre-operative screening" },
            { id: "t4", date: "Apr 15", type: "marketing", source: "Marketing Cloud", description: "Opened Spring Equipment Promotion", detail: "Click-through to DR X-Ray System product page" },
            { id: "t5", date: "Sep 15", type: "sales", source: "Sales Cloud", description: "Last field visit: Julia Richter", detail: "Equipment refresh discussed — Andreas undecided. 'Need to see the ROI first.'" },
            { id: "t6", date: "Mar 2016", type: "sales", source: "Sales Cloud", description: "Equipment purchase: Catalyst One Analyzer", detail: "First purchase — €8,500. No further equipment purchase since." }
        ]
    },

    andersen: {
        practiceName: "Andersen Audiologi",
        contactName: "Lars Andersen",
        specialization: "Audiology (private practice)",
        practiceSize: "1 Audiologist, solo practice",
        location: "København, Denmark",
        engagementScore: 82,
        customerSince: "Jan 2022",
        lifetimeValue: 126000,
        daysSinceLastOrder: 45,
        segment: "High Potential",
        preferredChannel: "Email",
        hasMarketingConsent: true,
        reactivationSignal: "Service contract renewal approaching — Nov 2026. SmartRIC demo requested.",
        whiteSpaceScore: 68,
        actions: [
            {
                id: "a1",
                label: "Create Upsell Opportunity",
                variant: "neutral",
                icon: "utility:opportunity",
                modalTitle: "Upsell Opportunity — Lars Andersen",
                modalBody: "Recommended based on product refresh cycle (3 years) and new SmartRIC interest.\n\nProducts:\n• Widex SmartRIC (10 units) — DKK 148,000\n• Fitting Station Pro Upgrade — DKK 32,000\n\nTotal: DKK 180,000 | Stage: Discovery | Close Date: Aug 2026",
                confirmLabel: "Create Opportunity",
                toastTitle: "Opportunity created",
                toastMessage: "Lars Andersen — SmartRIC Upgrade — DKK 180,000",
                linkId: "006J900000AWzeUIAT"
            },
            {
                id: "a2",
                label: "Schedule Visit",
                variant: "neutral",
                icon: "utility:event",
                modalTitle: "Schedule Visit — Lars Andersen",
                modalBody: "Choose a date and time below. A 30-minute Visit event will be created and added to your route.",
                confirmLabel: "Add to Route",
                toastTitle: "Visit scheduled",
                toastMessage: "Lars Andersen added to route."
            }
        ],
        products: [
            { id: "p1", name: "Widex Moment Sheer 440", category: "Hearing Aids — RIC", purchaseDate: "Jan 2024", serial: "WDX-2024-08812-L" },
            { id: "p2", name: "Widex Moment Sheer 440", category: "Hearing Aids — RIC", purchaseDate: "Jan 2024", serial: "WDX-2024-08813-R" },
            { id: "p3", name: "Signia Pure Charge&Go IX", category: "Hearing Aids — RIC", purchaseDate: "Mar 2025", serial: "SIG-2025-10221-L" },
            { id: "p4", name: "Widex SmartRIC", category: "Hearing Aids — RIC", purchaseDate: "Sep 2025", serial: "WDX-2025-14001-D" }
        ],
        productCategories: [
            { id: "cat1", name: "Hearing Aids — RIC", owned: true, note: "Widex Moment, Signia Pure, SmartRIC" },
            { id: "cat2", name: "Hearing Aids — CIC/ITC", owned: false, note: "Signia Silk IX recommended" },
            { id: "cat3", name: "Fitting Equipment", owned: true, note: "Fitting Station Pro" },
            { id: "cat4", name: "Software & Apps", owned: false, note: "Widex Remote Care, Signia TeleCare" },
            { id: "cat5", name: "Service Contracts", owned: true, note: "Renewal Nov 2026" }
        ],
        contracts: [
            { id: "c1", name: "Widex Preferred Partner 2026", status: "Active", renewalDate: "Dec 2026", daysToRenewal: 218, annualValue: 42000, progressPercent: 41 }
        ],
        academy: {
            totalCredits: 24,
            seminarsAttended: 5,
            certificationsEarned: 1,
            recentSeminars: [
                { id: "s1", name: "SmartRIC Advanced Fitting Workshop", date: "May 2026", credits: 8 },
                { id: "s2", name: "Signia IX Product Launch Training", date: "Jan 2025", credits: 6 },
                { id: "s3", name: "Tinnitus Management with Sound Therapy", date: "Sep 2024", credits: 6 },
                { id: "s4", name: "Widex Moment Sheer — First Fit Optimization", date: "Feb 2024", credits: 4 }
            ]
        },
        resetContract: {
            year: 2026,
            soll: 45000,
            istYTD: 18500,
            istRatio: 41,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [3200, 3800, 4100, 3600, 3800, null, null, null, null, null, null, null]
        },
        timeline: [
            { id: "t1", date: "May 22", type: "sales", source: "Sales Cloud", description: "Field visit: Sonic Vance — SmartRIC demo", detail: "Lars interested in upgrading 10 patient devices to SmartRIC. Requested trial unit." },
            { id: "t2", date: "May 12", type: "lab", source: "IoT Platform", description: "Device alert: WDX-2024-08812-L — battery cycles 600+", detail: "Patient Lars H. device approaching battery replacement threshold." },
            { id: "t3", date: "Apr 28", type: "marketing", source: "Marketing Cloud", description: "Opened: SmartRIC Launch Event invitation", detail: "Click-through to event registration page. Did not complete registration." },
            { id: "t4", date: "Apr 15", type: "lab", source: "IoT Platform", description: "3 devices synced — normal telemetry", detail: "All patient devices reporting healthy. No alerts." },
            { id: "t5", date: "Mar 20", type: "sales", source: "Sales Cloud", description: "Order: Signia Pure Charge&Go IX (2 units)", detail: "DKK 19,800 — new patient fitting. Expressed interest in CIC models." },
            { id: "t6", date: "Jan 2024", type: "sales", source: "Sales Cloud", description: "Initial order: Widex Moment Sheer 440 (4 units)", detail: "First WSA purchase — DKK 59,200. Practice setup + demo unit." }
        ]
    },

    default: {
        practiceName: "Veterinarian Practice",
        contactName: "—",
        specialization: "—",
        practiceSize: "—",
        location: "—",
        engagementScore: 0,
        customerSince: "—",
        lifetimeValue: 0,
        daysSinceLastOrder: 0,
        segment: "—",
        preferredChannel: "—",
        hasMarketingConsent: false,
        reactivationSignal: null,
        whiteSpaceScore: 0,
        actions: [],
        products: [],
        productCategories: [],
        contracts: [],
        academy: { totalCredits: 0, seminarsAttended: 0, certificationsEarned: 0, recentSeminars: [] },
        timeline: []
    }
};

export default class VeterinaryAccount360V2 extends NavigationMixin(LightningElement) {
    @api recordId;

    _expandedItems = {};
    showModal = false;
    _activeAction = null;
    scheduleDate = new Date().toISOString().slice(0, 10);
    scheduleTime = '09:00';

    // Upsell modal state
    @track showUpsellModal = false;
    @track _upsellProducts = [];       // [{pbeId, productId, name, unitPrice}]
    @track _lineItems = [];            // [{key, pbeId, name, unitPrice, qty, lineTotal}]
    @track _oppName    = 'DR X-Ray System + VetConnect PLUS — Andreas Mertel';
    @track _stage      = 'Discovery';
    @track _closeDate  = '';
    @track _upsellSaving = false;

    @wire(getProducts)
    wiredProducts({ data }) {
        if (data) {
            this._upsellProducts = data;
            if (this.recordId === ANDERSEN_ID) {
                const defaults = ['Widex SmartRIC'];
                this._lineItems = data
                    .filter(p => defaults.includes(p.name))
                    .map((p, i) => this._makeLineItem(p, i));
                this._oppName = 'SmartRIC Upgrade — Lars Andersen';
            } else {
                const defaults = ['DR X-Ray System', 'VetConnect PLUS Subscription'];
                this._lineItems = data
                    .filter(p => defaults.includes(p.name))
                    .map((p, i) => this._makeLineItem(p, i));
            }
        }
    }

    get account() {
        if (this.recordId === MERTEL_ID) return DATA.mertel;
        if (this.recordId === ANDERSEN_ID) return DATA.andersen;
        return DATA.default;
    }

    get resetKpi() {
        const rc = this.account.resetContract;
        if (!rc || rc.istRatio == null) return null;
        const m = new Date().getMonth() + 1;
        const pct = Math.round((rc.istRatio / m) * 12);
        const arrow = pct >= 105 ? '↑' : pct >= 90 ? '≈' : '↓';
        const css = pct >= 105 ? 'reset-kpi reset-kpi_above' : pct >= 90 ? 'reset-kpi reset-kpi_on' : 'reset-kpi reset-kpi_below';
        return { pct, label: `${arrow} ${pct}% of contracted volume`, css };
    }

    get contractRenewalDays() {
        return this.account.contracts.length > 0 ? this.account.contracts[0].daysToRenewal : "—";
    }

    get hasReactivationSignal() {
        return !!this.account.reactivationSignal;
    }

    get categoryItems() {
        return this.account.productCategories.map(cat => ({
            ...cat,
            cardClass: cat.owned ? "category-card category-card_owned" : "category-card category-card_opportunity"
        }));
    }

    get timelineItems() {
        return this.account.timeline.map(item => ({
            ...item,
            dotClass: `timeline-dot timeline-dot_${item.type}`,
            sourceClass: `source-badge source-badge_${item.type}`,
            expanded: !!this._expandedItems[item.id],
            expandIcon: this._expandedItems[item.id] ? "utility:chevrondown" : "utility:chevronright"
        }));
    }

    get modalTitle() {
        return this._activeAction ? this._activeAction.modalTitle : "";
    }

    get modalBody() {
        return this._activeAction ? this._activeAction.modalBody : "";
    }

    get modalConfirmLabel() {
        return this._activeAction ? this._activeAction.confirmLabel : "Confirm";
    }

    get isScheduleAction() {
        return this._activeAction && this._activeAction.id === 'a2';
    }

    get isUpsellAction() {
        return this._activeAction && this._activeAction.id === 'a1';
    }

    // ── Upsell modal computed ────────────────────────────────────────────────

    get productOptions() {
        const added = new Set(this._lineItems.map(l => l.pbeId));
        return this._upsellProducts
            .filter(p => !added.has(p.pbeId))
            .map(p => ({ label: `${p.name} — €${p.unitPrice.toLocaleString()}`, value: p.pbeId }));
    }

    get lineItems() { return this._lineItems; }

    get upsellTotal() {
        return this._lineItems.reduce((s, l) => s + l.lineTotal, 0);
    }

    get upsellTotalLabel() {
        return `€${this.upsellTotal.toLocaleString()}`;
    }

    get oppName()    { return this._oppName; }
    get oppStage()   { return this._stage; }
    get oppClose()   { return this._closeDate; }

    get stageOptions() {
        return [
            { label: 'Discovery',      value: 'Discovery' },
            { label: 'Qualification',  value: 'Qualification' },
            { label: 'Proposal/Quote', value: 'Proposal/Quote' },
            { label: 'Negotiation',    value: 'Negotiation' }
        ];
    }

    get hasLines()        { return this._lineItems.length > 0; }
    get upsellSaving()    { return this._upsellSaving; }
    get canAddProduct()   { return this.productOptions.length > 0; }

    _makeLineItem(p, key) {
        return { key: String(key ?? Date.now()), pbeId: p.pbeId, name: p.name, unitPrice: p.unitPrice, qty: 1, lineTotal: p.unitPrice };
    }

    // ── Upsell handlers ──────────────────────────────────────────────────────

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

    handleOppNameChange(evt)  { this._oppName    = evt.target.value; }
    handleStageChange(evt)    { this._stage      = evt.detail.value; }
    handleCloseDateChange(evt){ this._closeDate  = evt.target.value; }

    handleUpsellConfirm() {
        if (!this.hasLines) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Add at least one product', variant: 'warning' }));
            return;
        }
        this._upsellSaving = true;
        const lines = this._lineItems.map(l => ({ pbeId: l.pbeId, qty: l.qty, unitPrice: l.unitPrice }));
        createUpsellOpportunity({
            accountId:     MERTEL_ID,
            oppName:       this._oppName,
            stageName:     this._stage,
            closeDate:     this._closeDate,
            lineItemsJson: JSON.stringify(lines)
        })
        .then(oppId => {
            this._upsellSaving  = false;
            this.showUpsellModal = false;
            this.showModal       = false;
            this._activeAction   = null;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Opportunity created',
                message: `${this._oppName} — ${this.upsellTotalLabel}`,
                variant: 'success'
            }));
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: { recordId: oppId, actionName: 'view' }
            });
        })
        .catch(err => {
            this._upsellSaving = false;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Error',
                message: err?.body?.message || 'Could not create opportunity.',
                variant: 'error'
            }));
        });
    }

    handleUpsellCancel() {
        this.showUpsellModal = false;
        this.showModal       = false;
        this._activeAction   = null;
    }

    // ── Generic action handlers ──────────────────────────────────────────────

    handleScheduleDateChange(evt) { this.scheduleDate = evt.target.value; }
    handleScheduleTimeChange(evt) { this.scheduleTime = evt.target.value; }

    handleToggleExpand(evt) {
        const id = evt.currentTarget.dataset.id;
        this._expandedItems = { ...this._expandedItems, [id]: !this._expandedItems[id] };
    }

    handleActionClick(evt) {
        const actionId = evt.currentTarget.dataset.actionId;
        this._activeAction = this.account.actions.find(a => a.id === actionId);
        if (actionId === 'a1') {
            const closeDefault = new Date();
            closeDefault.setDate(closeDefault.getDate() + 60);
            this._closeDate = closeDefault.toISOString().slice(0, 10);
            this.showUpsellModal = true;
        } else {
            this.showModal = true;
        }
    }

    handleModalConfirm() {
        this.showModal = false;
        const action = this._activeAction;
        this._activeAction = null;

        if (action.id === 'a2') {
            scheduleVisitOnDate({
                accountId:   MERTEL_ID,
                accountName: 'Andreas Mertel',
                visitTime:   this.scheduleTime,
                visitDate:   this.scheduleDate
            })
            .then(() => {
                this.dispatchEvent(new ShowToastEvent({ title: action.toastTitle, message: action.toastMessage, variant: 'success' }));
            })
            .catch(err => {
                this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: err?.body?.message || 'Could not schedule visit.', variant: 'error' }));
            });
        } else {
            this.dispatchEvent(new ShowToastEvent({ title: action.toastTitle, message: action.toastMessage, variant: 'success' }));
        }
    }

    handleModalCancel() {
        this.showModal = false;
        this._activeAction = null;
    }
}
