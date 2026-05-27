import { LightningElement, api, wire } from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getData from "@salesforce/apex/AntechEnterprise360Ctrl.getData";

const GROUP_DATA = {
    groupName: "VetGroup Süd GmbH",
    contactName: "Dr. Klaus Weber",
    contactTitle: "Head of Procurement",
    location: "München, Germany",
    employees: 310,
    tier: "Platinum",
    customerSince: "Jan 2019",
    contractType: "Master Agreement",
    contractExpiry: "Jun 2028",
    daysToExpiry: 762,

    kpis: {
        totalLocations: 21,
        locationsLive: 18,
        annualSpend: 520000,
        previousSpend: 497000,
        savingsYTD: 78000,
        complianceRate: 96,
        previousCompliance: 45,
        targetAchievement: 130,
        maverickLocations: 1,
        avgOrderValue: 24760
    },

    rolloutWaves: [
        { id: "w1", name: "Wave 1 — München", locations: 6, live: 6, status: "complete", date: "Nov 2025" },
        { id: "w2", name: "Wave 2 — Stuttgart", locations: 5, live: 5, status: "complete", date: "Jan 2026" },
        { id: "w3", name: "Wave 3 — Nürnberg", locations: 5, live: 4, status: "complete", date: "Feb 2026" },
        { id: "w4", name: "Wave 4 — Augsburg/München", locations: 5, live: 2, status: "in-progress", date: "Mar 2026" }
    ],

    locationPerformance: [
        { id: "l1", name: "München Maxvorstadt", city: "München", spend: 35000, status: "Live", compliant: true, maverick: false, rank: 1 },
        { id: "l2", name: "München Altstadt", city: "München", spend: 28000, status: "Live", compliant: true, maverick: false, rank: 2 },
        { id: "l3", name: "Nürnberg Altstadt", city: "Nürnberg", spend: 27500, status: "Live", compliant: true, maverick: false, rank: 3 },
        { id: "l4", name: "Stuttgart Mitte", city: "Stuttgart", spend: 26000, status: "Live", compliant: true, maverick: false, rank: 4 },
        { id: "l5", name: "München Bogenhausen", city: "München", spend: 85000, status: "Live", compliant: false, maverick: true, lowSample: true, rank: 1 },
        { id: "l6", name: "München Pasing", city: "München", spend: 15000, status: "Delayed", compliant: true, maverick: false, lowSample: false, rank: 18 }
    ],

    contracts: [
        { id: "c1", name: "Master Agreement Diagnostics", status: "Active", annualValue: 400000, renewalDate: "Jun 2028", progressPercent: 67 },
        { id: "c2", name: "Service Level Agreement", status: "Active", annualValue: 48000, renewalDate: "Dec 2026", progressPercent: 42 },
        { id: "c3", name: "VetOS Enterprise License", status: "Active", annualValue: 72000, renewalDate: "Mar 2027", progressPercent: 55 }
    ],

    timeline: [
        { id: "t1", date: "May 11", type: "alert", description: "Rollout stalled: München Pasing — >14 days delayed", detail: "Auto-created Case #FRaCm. Reason: Site manager unavailable." },
        { id: "t2", date: "May 8", type: "rollout", description: "Augsburg Lechhausen — VetOS activated, training complete", detail: "Wave 4 progress: 2/5 locations live" },
        { id: "t4", date: "Apr 28", type: "executive", description: "Q1 Business Review with CFO — ROI approved", detail: "€78K savings presented, 130% target achievement confirmed." },
        { id: "t6", date: "Apr 2", type: "contract", description: "Volume rebate triggered: Platinum tier reached", detail: "Annual spend exceeded €500K threshold — automatic upgrade from Gold" },
        { id: "t7", date: "Mar 15", type: "rollout", description: "Wave 4 kick-off: Augsburg/München — 5 locations", detail: "Target completion: May 2026. Equipment shipped to all 5 sites." }
    ],

    isLegacy: true
};

const DHG_ID = "001J900000K1RTEIA3";

const CHILD_ACCOUNTS = {
    "001J900000K1RTJIA3": "Dansk Hørecenter — København City",
    "001J900000K1RTOIA3": "Dansk Hørecenter — Aarhus",
    "001J900000K1RTTIA3": "Dansk Hørecenter — Odense",
    "001J900000K1RTYIA3": "Dansk Hørecenter — Aalborg",
    "001J900000K1RTdIAN": "Dansk Hørecenter — Esbjerg",
    "001J900000K1RVkIAN": "Dansk Hørecenter — Roskilde",
    "001J900000K1RVlIAN": "Dansk Hørecenter — Kolding",
    "001J900000K1RVmIAN": "Dansk Hørecenter — Herning"
};

const DHG_DATA = {
    groupName: "Dansk Hørecenter Gruppen",
    contactName: "Mette Nielsen",
    contactId: "003J900000ITL2zIAH",
    tier: "Platinum",
    customerSince: "Apr 2024",
    rebateLevel: "15%",
    agreementName: "Master Framework 2024–2028",
    agreementExpiry: "Mar 2028",
    daysToExpiry: 669,

    kpis: {
        revenueYTD: 738000,
        revenueTarget: 890000,
        targetAchievementPct: 83,
        unitsDispensed: 312,
        unitTarget: 380,
        returnRate: 4.2,
        returnRateTarget: 5.0,
        supportCosts: 28400,
        supportCostRatio: 3.8,
        avgSellingPrice: 2365
    },

    portfolio: [
        { id: "p1", productId: "01tJ9000000n53vIAA", name: "Signia Pure Charge&Go IX", icon: "standard:product", units: 89, pct: 29, assets: [
            { id: "02iJ9000006CVvIIAW", serial: "SIG-2024-06701-L", location: "København City" },
            { id: "02iJ9000006CVvJIAW", serial: "SIG-2024-06702-R", location: "København City" },
            { id: "02iJ9000006CVvNIAW", serial: "SIG-2024-07201-R", location: "Aarhus" },
            { id: "02iJ9000006CVvRIAW", serial: "SIG-2024-07555-L", location: "Odense" },
            { id: "02iJ9000006CVvTIAW", serial: "SIG-2024-07890-R", location: "Aalborg" },
            { id: "02iJ9000006CVvVIAW", serial: "SIG-2025-11800-R", location: "Esbjerg" },
            { id: "02iJ9000006CVxsIAG", serial: "SIG-2026-20101-L", location: "Roskilde" },
            { id: "02iJ9000006CVxtIAG", serial: "SIG-2026-20102-R", location: "Roskilde" },
            { id: "02iJ9000006CVy0IAG", serial: "SIG-2026-20601-L", location: "Herning" },
            { id: "02iJ9000006CVvGIAW", serial: "SIG-2025-10221-L", location: "Andersen Audiologi" }
        ]},
        { id: "p2", productId: "01tJ9000000n540IAA", name: "Signia Silk Charge&Go IX", icon: "standard:product_item", units: 53, pct: 17, assets: [
            { id: "02iJ9000006CVvLIAW", serial: "SIG-2025-11003-L", location: "København City" },
            { id: "02iJ9000006CVvPIAW", serial: "SIG-2025-11044-L", location: "Odense" },
            { id: "02iJ9000006CVxvIAG", serial: "SIG-2026-20301-L", location: "Kolding" },
            { id: "02iJ9000006CVxwIAG", serial: "SIG-2026-20302-R", location: "Kolding" }
        ]},
        { id: "p3", productId: "01tJ9000000n4p1IAA", name: "Widex Moment Sheer 440", icon: "standard:product", units: 64, pct: 21, assets: [
            { id: "02iJ9000006CVvKIAW", serial: "WDX-2024-09501-L", location: "København City" },
            { id: "02iJ9000006CVvOIAW", serial: "WDX-2023-05441-L", location: "Aarhus" },
            { id: "02iJ9000006CVvQIAW", serial: "WDX-2024-09811-R", location: "Odense" },
            { id: "02iJ9000006CVvUIAW", serial: "WDX-2025-12001-L", location: "Esbjerg" },
            { id: "02iJ9000006CVxuIAG", serial: "WDX-2026-20201-L", location: "Roskilde" },
            { id: "02iJ9000006CVvEIAW", serial: "WDX-2024-08812-L", location: "Andersen Audiologi" },
            { id: "02iJ9000006CVvFIAW", serial: "WDX-2024-08813-R", location: "Andersen Audiologi" }
        ]},
        { id: "p4", productId: "01tJ9000000n545IAA", name: "Widex SmartRIC", icon: "standard:product_item", units: 34, pct: 11, assets: [
            { id: "02iJ9000006CVvMIAW", serial: "WDX-2025-14102-L", location: "Aarhus" },
            { id: "02iJ9000006CVvSIAW", serial: "WDX-2025-14200-L", location: "Aalborg" },
            { id: "02iJ9000006CVxxIAG", serial: "WDX-2026-20401-L", location: "Kolding" },
            { id: "02iJ9000006CVxyIAG", serial: "WDX-2026-20501-L", location: "Herning" },
            { id: "02iJ9000006CVxzIAG", serial: "WDX-2026-20502-R", location: "Herning" },
            { id: "02iJ9000006CVvHIAW", serial: "WDX-2025-14001-D", location: "Andersen Audiologi" }
        ]},
        { id: "p5", productId: "01tJ9000000n5C2IAI", name: "Rexton BiCore", icon: "standard:product_consumed", units: 48, pct: 15, assets: [] },
        { id: "p6", productId: "01tJ9000000n5C7IAI", name: "Audio Service Mood G5", icon: "standard:product_consumed", units: 24, pct: 7, assets: [] }
    ],

    childAccounts: [
        { id: "001J900000K1RTJIA3", name: "København City", units: 104, revenue: 220000, target: 200000, returns: 3, returnRate: 2.9, signal: null },
        { id: "001J900000K1RTOIA3", name: "Aarhus", units: 82, revenue: 185000, target: 180000, returns: 4, returnRate: 4.9, signal: null },
        { id: "001J900000K1RTTIA3", name: "Odense", units: 68, revenue: 168000, target: 170000, returns: 2, returnRate: 2.9, signal: "Below target" },
        { id: "001J900000K1RTYIA3", name: "Aalborg", units: 58, revenue: 155000, target: 160000, returns: 4, returnRate: 6.9, signal: "High return rate" },
        { id: "001J900000K1RTdIAN", name: "Esbjerg", units: 0, revenue: 0, target: 180000, returns: 0, returnRate: 0, signal: "Onboarding Jun 15" },
        { id: "001J900000K1RVkIAN", name: "Roskilde", units: 23, revenue: 61200, target: 120000, returns: 1, returnRate: 4.3, signal: null },
        { id: "001J900000K1RVlIAN", name: "Kolding", units: 18, revenue: 51000, target: 110000, returns: 0, returnRate: 0, signal: null },
        { id: "001J900000K1RVmIAN", name: "Herning", units: 15, revenue: 35000, target: 100000, returns: 1, returnRate: 6.7, signal: null }
    ],

    agreements: [
        { id: "sa1", recordId: "0YAJ9000000L2oCOAS", name: "DHG Master Framework Agreement 2024–2028", type: "Volume", annualValue: 890000, status: "Active", renewalDate: "Mar 2028", progressPercent: 83, currency: "DKK", detail: "4-year exclusive framework. 5 locations, Platinum tier (15% rebate). Volume target: 380 units/yr. Current trajectory: 83% at month 5." },
        { id: "sa2", recordId: "0YAJ9000000L2oDOAS", name: "Signia IX Launch Agreement 2025", type: "Product Launch", annualValue: 210000, status: "Active", renewalDate: "Dec 2025", progressPercent: 92, currency: "DKK", detail: "200-unit launch commitment for Signia IX range. 180 delivered, 20 remaining. On track. Triggers additional 2% rebate on completion." }
    ],

    orderVolume: {
        year: 2026,
        soll: 380,
        istYTD: 312,
        istRatio: 82,
        monthLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        monthly: [62, 58, 71, 68, 53, null, null, null, null, null, null, null]
    },

    isLegacy: false
};

export default class AntechEnterprise360 extends NavigationMixin(LightningElement) {
    @api recordId;
    showUpsellModal = false;
    oppName = "";
    oppStage = "Prospecting";
    oppClose = "";
    lineItems = [];
    _expandedPortfolio = {};
    _expandedAgreements = {};
    _kpiBoost = 0;
    _unitBoost = 0;
    _liveData;

    @wire(getData, { accountId: "$recordId" })
    wiredEnterprise360(result) {
        this._liveData = result;
    }

    get group() {
        if (this.recordId === DHG_ID) {
            const live = this._liveData && this._liveData.data;
            if (live) {
                return {
                    ...DHG_DATA,
                    childAccounts: live.childAccounts.map(c => ({
                        ...c,
                        signal: c.target > 0 && c.revenue < c.target * 0.9 ? "Below target" :
                                c.returnRate > 5.0 ? "High return rate" :
                                c.units === 0 ? "Onboarding" : null
                    })),
                    portfolio: live.portfolio.map((p, i) => ({
                        id: "p" + (i + 1),
                        productId: p.productId,
                        name: p.name,
                        icon: "standard:product",
                        units: p.units,
                        pct: p.pct,
                        assets: (p.assets || []).map(a => ({ id: a.id, serial: a.serial, location: a.location }))
                    })),
                    kpis: {
                        ...DHG_DATA.kpis,
                        unitsDispensed: live.childAccounts.reduce((sum, c) => sum + c.units, 0),
                        revenueYTD: live.childAccounts.reduce((sum, c) => sum + c.revenue, 0)
                    }
                };
            }
            return DHG_DATA;
        }
        return GROUP_DATA;
    }

    get groupData() {
        return this.group;
    }

    get isLegacyView() {
        return this.group.isLegacy === true;
    }

    get isModernView() {
        return !this.isLegacyView;
    }

    // --- Modern (DHG) computed properties ---

    get targetAchievementPct() {
        const k = this.group.kpis;
        return Math.round(((k.revenueYTD + this._kpiBoost) / k.revenueTarget) * 100);
    }

    get revenueProgressLabel() {
        const k = this.group.kpis;
        return `${Math.round((k.revenueYTD + this._kpiBoost) / 1000)}K / ${Math.round(k.revenueTarget / 1000)}K`;
    }

    get revenueYTDComputed() {
        return this.group.kpis.revenueYTD + this._kpiBoost;
    }

    get unitsDispensedComputed() {
        return this.group.kpis.unitsDispensed + this._unitBoost;
    }

    get unitProgressLabel() {
        const k = this.group.kpis;
        return `${k.unitsDispensed + this._unitBoost} / ${k.unitTarget}`;
    }

    get unitAchievementPct() {
        const k = this.group.kpis;
        return Math.round(((k.unitsDispensed + this._unitBoost) / k.unitTarget) * 100);
    }

    get returnRateClass() {
        const k = this.group.kpis;
        return k.returnRate <= k.returnRateTarget ? "metric-delta metric-delta_positive" : "metric-delta metric-delta_negative";
    }

    get returnRateLabel() {
        const k = this.group.kpis;
        return k.returnRate <= k.returnRateTarget ? "Within target" : "Above target";
    }

    get portfolioColumns() {
        return [
            { label: "Product", fieldName: "productUrl", type: "url", typeAttributes: { label: { fieldName: "name" }, target: "_self" }, sortable: false },
            { label: "Units Dispensed", fieldName: "units", type: "number", cellAttributes: { alignment: "right" } },
            { label: "Mix %", fieldName: "pct", type: "number", cellAttributes: { alignment: "right" } },
            { label: "Registered Assets", fieldName: "totalRegistered", type: "number", cellAttributes: { alignment: "right" } },
            { type: "action", typeAttributes: { rowActions: [
                { label: "View Product", name: "view_product" },
                { label: "View Assets", name: "view_assets" }
            ]}}
        ];
    }

    get portfolioRows() {
        return (this.group.portfolio || []).map(p => ({
            ...p,
            productUrl: `/lightning/r/Product2/${p.productId}/view`,
            totalRegistered: p.assets ? p.assets.length : 0
        }));
    }

    get portfolioItems() {
        return (this.group.portfolio || []).map(p => ({
            ...p,
            expanded: !!this._expandedPortfolio[p.id],
            hasAssets: p.assets && p.assets.length > 0,
            totalRegistered: p.assets ? p.assets.length : 0,
            chevronIcon: this._expandedPortfolio[p.id] ? "utility:chevrondown" : "utility:chevronright"
        }));
    }

    get childAccountCount() {
        return (this.group.childAccounts || []).length;
    }

    get portfolioCount() {
        return (this.group.portfolio || []).length;
    }

    get agreementCount() {
        return (this.group.agreements || []).length;
    }

    get childAccountColumns() {
        return [
            { label: "Location", fieldName: "nameUrl", type: "url", typeAttributes: { label: { fieldName: "name" }, target: "_self" }, sortable: false },
            { label: "Units", fieldName: "units", type: "number", cellAttributes: { alignment: "right" } },
            { label: "Revenue (DKK)", fieldName: "revenue", type: "number", cellAttributes: { alignment: "right" } },
            { label: "vs Target", fieldName: "achievementLabel", type: "text", cellAttributes: { alignment: "right" } },
            { label: "Return Rate", fieldName: "returnLabel", type: "text", cellAttributes: { alignment: "right" } },
            { label: "Signal", fieldName: "signal", type: "text" },
            { type: "action", typeAttributes: { rowActions: [
                { label: "View Account", name: "view" },
                { label: "Schedule Visit", name: "visit" },
                { label: "Create Case", name: "case" }
            ]}}
        ];
    }

    get childAccountRows() {
        return (this.group.childAccounts || []).map(m => ({
            ...m,
            nameUrl: `/lightning/r/Account/${m.id}/view`,
            achievementLabel: m.target > 0 ? `${Math.round((m.revenue / m.target) * 100)}%` : "—",
            returnLabel: `${m.returnRate}%`
        }));
    }

    get agreementColumns() {
        return [
            { label: "Agreement", fieldName: "agreementUrl", type: "url", typeAttributes: { label: { fieldName: "name" }, target: "_self" } },
            { label: "Type", fieldName: "type", type: "text" },
            { label: "Annual Value (DKK)", fieldName: "annualValue", type: "currency", typeAttributes: { currencyCode: "DKK", maximumFractionDigits: 0 }, cellAttributes: { alignment: "right" } },
            { label: "Renewal", fieldName: "renewalDate", type: "text" },
            { label: "Fulfilled", fieldName: "progressLabel", type: "text", cellAttributes: { alignment: "right" } },
            { label: "Status", fieldName: "status", type: "text" },
            { type: "action", typeAttributes: { rowActions: [
                { label: "View Agreement", name: "view" }
            ]}}
        ];
    }

    get agreementRows() {
        return (this.group.agreements || []).map(a => ({
            ...a,
            agreementUrl: a.recordId ? `/lightning/r/SalesAgreement/${a.recordId}/view` : null,
            progressLabel: `${a.progressPercent}%`
        }));
    }

    get agreementItems() {
        return (this.group.agreements || []).map(a => ({
            ...a,
            expanded: !!this._expandedAgreements[a.id]
        }));
    }

    get orderVolumeData() {
        return this.group.orderVolume || null;
    }

    // --- Upsell Opportunity ---

    get stageOptions() {
        return [
            { label: "Prospecting", value: "Prospecting" },
            { label: "Qualification", value: "Qualification" },
            { label: "Proposal", value: "Proposal/Price Quote" },
            { label: "Negotiation", value: "Negotiation/Review" }
        ];
    }

    get productOptions() {
        return (this.group.portfolio || []).map(p => ({
            label: p.name,
            value: p.id
        }));
    }

    get canAddProduct() {
        return this.lineItems.length < 6;
    }

    get upsellTotalLabel() {
        const total = this.lineItems.reduce((s, l) => s + l.qty * l.unitPrice, 0);
        return `DKK ${total.toLocaleString()}`;
    }

    handleUpsellOpen() {
        this.oppName = `${this.group.groupName} — Expansion 2027`;
        this.oppStage = "Prospecting";
        this.oppClose = "2027-03-31";
        this.lineItems = [
            { key: "li1", name: "Signia Pure Charge&Go IX", qty: 20, unitPrice: 2800, lineTotal: 56000 },
            { key: "li2", name: "Widex Moment Sheer 440", qty: 15, unitPrice: 2400, lineTotal: 36000 }
        ];
        this.showUpsellModal = true;
    }

    handleOppNameChange(evt) { this.oppName = evt.target.value; }
    handleStageChange(evt) { this.oppStage = evt.detail.value; }
    handleCloseDateChange(evt) { this.oppClose = evt.target.value; }

    handleQtyChange(evt) {
        const key = evt.target.dataset.key;
        this.lineItems = this.lineItems.map(l =>
            l.key === key ? { ...l, qty: Number(evt.target.value), lineTotal: Number(evt.target.value) * l.unitPrice } : l
        );
    }

    handlePriceChange(evt) {
        const key = evt.target.dataset.key;
        this.lineItems = this.lineItems.map(l =>
            l.key === key ? { ...l, unitPrice: Number(evt.target.value), lineTotal: l.qty * Number(evt.target.value) } : l
        );
    }

    handleRemoveLine(evt) {
        const key = evt.target.dataset.key;
        this.lineItems = this.lineItems.filter(l => l.key !== key);
    }

    handleAddProduct(evt) {
        const prodId = evt.detail.value;
        const prod = (this.group.portfolio || []).find(p => p.id === prodId);
        if (!prod) return;
        const key = `li${Date.now()}`;
        this.lineItems = [...this.lineItems, { key, name: prod.name, qty: 10, unitPrice: 2400, lineTotal: 24000 }];
    }

    handleUpsellCancel() {
        this.showUpsellModal = false;
    }

    handleUpsellConfirm() {
        const totalRevenue = this.lineItems.reduce((s, l) => s + l.qty * l.unitPrice, 0);
        const totalUnits = this.lineItems.reduce((s, l) => s + l.qty, 0);
        this._kpiBoost = this._kpiBoost + totalRevenue;
        this._unitBoost = this._unitBoost + totalUnits;
        this.showUpsellModal = false;
        this.dispatchEvent(new ShowToastEvent({
            title: "Opportunity created",
            message: `${this.oppName} — ${this.upsellTotalLabel}. KPIs updated.`,
            variant: "success"
        }));
    }

    // --- Navigation ---

    handleAccountClick(evt) {
        evt.preventDefault();
        const accountId = evt.currentTarget.dataset.id;
        this[NavigationMixin.Navigate]({
            type: "standard__recordPage",
            attributes: { recordId: accountId, actionName: "view" }
        });
    }

    handleDatatableRowAction(evt) {
        const action = evt.detail.action.name;
        const row = evt.detail.row;
        if (action === "view") {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: row.id, actionName: "view" }
            });
        } else if (action === "visit") {
            this.dispatchEvent(new ShowToastEvent({
                title: "Visit scheduled",
                message: `Visit planned for ${CHILD_ACCOUNTS[row.id] || row.name}`,
                variant: "success"
            }));
        } else if (action === "case") {
            this[NavigationMixin.Navigate]({
                type: "standard__objectPage",
                attributes: { objectApiName: "Case", actionName: "new" }
            });
        }
    }

    handleRowAction(evt) {
        const action = evt.detail.value;
        const accountId = evt.target.dataset.id;
        if (action === "view") {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: accountId, actionName: "view" }
            });
        } else if (action === "visit") {
            this.dispatchEvent(new ShowToastEvent({
                title: "Visit scheduled",
                message: `Visit planned for ${CHILD_ACCOUNTS[accountId] || "account"}`,
                variant: "success"
            }));
        } else if (action === "case") {
            this[NavigationMixin.Navigate]({
                type: "standard__objectPage",
                attributes: { objectApiName: "Case", actionName: "new" }
            });
        }
    }

    // --- Expand/Collapse & Navigation ---

    handleContactClick(evt) {
        evt.preventDefault();
        const contactId = this.group.contactId;
        if (contactId) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: contactId, actionName: "view" }
            });
        }
    }

    handleAgreementClick(evt) {
        evt.preventDefault();
        const recordId = evt.currentTarget.dataset.id;
        if (recordId) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId, actionName: "view" }
            });
        }
    }

    handlePortfolioToggle(evt) {
        const id = evt.currentTarget.dataset.id;
        this._expandedPortfolio = { ...this._expandedPortfolio, [id]: !this._expandedPortfolio[id] };
    }

    handleAgreementToggle(evt) {
        const id = evt.currentTarget.dataset.id;
        this._expandedAgreements = { ...this._expandedAgreements, [id]: !this._expandedAgreements[id] };
    }

    handleAssetClick(evt) {
        evt.preventDefault();
        const assetId = evt.currentTarget.dataset.id;
        if (assetId) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: assetId, actionName: "view" }
            });
        }
    }

    handlePortfolioRowAction(evt) {
        const action = evt.detail.action.name;
        const row = evt.detail.row;
        if (action === "view_product" && row.productId) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: row.productId, actionName: "view" }
            });
        } else if (action === "view_assets" && row.assets && row.assets.length > 0) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: row.assets[0].id, actionName: "view" }
            });
        }
    }

    handleAgreementRowAction(evt) {
        const action = evt.detail.action.name;
        const row = evt.detail.row;
        if (action === "view" && row.recordId) {
            this[NavigationMixin.Navigate]({
                type: "standard__recordPage",
                attributes: { recordId: row.recordId, actionName: "view" }
            });
        }
    }

    // --- Legacy (VetGroup) computed properties ---

    get complianceDelta() {
        const k = this.groupData.kpis;
        return `+${k.complianceRate - k.previousCompliance}pp`;
    }

    get spendGrowth() {
        const k = this.groupData.kpis;
        if (!k.previousSpend) return "New";
        const pct = Math.round(((k.annualSpend - k.previousSpend) / k.previousSpend) * 100);
        return `+${pct}%`;
    }

    get rolloutPercent() {
        return Math.round((this.groupData.kpis.locationsLive / this.groupData.kpis.totalLocations) * 100);
    }

    get rolloutWaveItems() {
        return (this.groupData.rolloutWaves || []).map(w => ({
            ...w,
            progressPercent: Math.round((w.live / w.locations) * 100),
            progressLabel: `${w.live}/${w.locations}`,
            statusClass: `wave-status wave-status_${w.status}`,
            statusLabel: w.status === "complete" ? "Complete" : "In Progress"
        }));
    }

    get locationRows() {
        return (this.groupData.locationPerformance || []).map(loc => ({
            ...loc,
            rowClass: loc.maverick
                ? "location-row location-row_maverick"
                : loc.status === "Delayed"
                    ? "location-row location-row_delayed"
                    : "location-row",
            statusClass: `loc-status loc-status_${loc.status.toLowerCase()}`,
            complianceLabel: loc.compliant ? "✓" : "✗",
            complianceClass: loc.compliant ? "compliance-yes" : "compliance-no",
            alert: loc.maverick && loc.lowSample ? "Maverick + Low Sample" : loc.maverick ? "Maverick Spend" : loc.lowSample ? "Low Sample Flags" : loc.status === "Delayed" ? "Stalled >14d" : ""
        }));
    }

    get contractItems() {
        return this.groupData.contracts || [];
    }

    get timelineItems() {
        return (this.groupData.timeline || []).map(item => ({
            ...item,
            dotClass: `timeline-dot timeline-dot_${item.type}`,
            sourceClass: `source-badge source-badge_${item.type}`
        }));
    }
}
