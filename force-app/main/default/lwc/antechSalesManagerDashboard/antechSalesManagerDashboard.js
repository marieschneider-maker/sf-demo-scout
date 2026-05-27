import { LightningElement } from "lwc";
import Id from "@salesforce/user/Id";

const SONIC_ID = "005J9000002BPqKIAW";

const SEGMENT_DATA = [
    { id: "s1", name: "Solo Practices", accounts: 9, revenue: 94000, target: 110000, growth: 12, avgDealSize: 10444, whiteSpaceScore: 74, color: "#1b96ff" },
    { id: "s2", name: "Vet Clinics", accounts: 5, revenue: 72000, target: 80000, growth: 8, avgDealSize: 14400, whiteSpaceScore: 55, color: "#0070d2" },
    { id: "s3", name: "Clinic Chains", accounts: 22, revenue: 520000, target: 480000, growth: 18, avgDealSize: 23636, whiteSpaceScore: 38, color: "#032d60" }
];

const CAMPAIGN_ROI = [
    { id: "c1", type: "Field Events / Webinars", spend: 8200, pipeline: 68000, roi: 729, leads: 14, segment: "Solo Practices" },
    { id: "c2", type: "Email Campaigns", spend: 3100, pipeline: 22000, roi: 610, leads: 31, segment: "All Segments" },
    { id: "c3", type: "Trade Shows", spend: 12000, pipeline: 58000, roi: 383, leads: 22, segment: "Clinic Chains" },
    { id: "c4", type: "Direct Mail", spend: 4500, pipeline: 14000, roi: 211, leads: 9, segment: "Solo Practices" },
    { id: "c5", type: "Digital Ads", spend: 6800, pipeline: 31000, roi: 356, leads: 18, segment: "Vet Clinics" }
];

const TOP_REPS = [
    { id: "r1", name: "Anto Müller", territory: "München", revenue: 342000, target: 300000, attainment: 114, visits: 87, deals: 12 },
    { id: "r2", name: "Sarah Berger", territory: "Stuttgart", revenue: 198000, target: 210000, attainment: 94, visits: 73, deals: 9 },
    { id: "r3", name: "Klaus Werner", territory: "Nürnberg", revenue: 146000, target: 160000, attainment: 91, visits: 61, deals: 7 }
];

const PIPELINE_ALERTS = [
    { id: "a1", type: "warning", message: "3 Solo Practice accounts with equipment >8 yrs — no opp created", action: "Review Now" },
    { id: "a2", type: "alert", message: "München Pasing rollout stalled 22 days — at risk €15K ARR", action: "Escalate" },
    { id: "a3", type: "info", message: "VetGroup Süd renewal: €520K master agreement — Jun 2028", action: "Prep Renewal" }
];

const TOTAL_REVENUE = 686000;
const TOTAL_TARGET = 670000;
const REACTIVATION_SIGNALS = 4;
const EXPIRING_CONTRACTS = 3;

const WSA_SEGMENT_DATA = [
    { id: "s1", name: "Solo Audiologists", accounts: 1, revenue: 42000, target: 45000, growth: 0, avgDealSize: 42000, whiteSpaceScore: 68, color: "#1b96ff" },
    { id: "s2", name: "Hearing Centers", accounts: 5, revenue: 728000, target: 720000, growth: 0, avgDealSize: 145600, whiteSpaceScore: 42, color: "#0070d2" },
    { id: "s3", name: "Purchasing Associations", accounts: 1, revenue: 890000, target: 900000, growth: 0, avgDealSize: 890000, whiteSpaceScore: 35, color: "#032d60" }
];

const WSA_CAMPAIGN_ROI = [
    { id: "c1", type: "Product Launch Events", spend: 12000, pipeline: 148000, roi: 1133, leads: 8, segment: "All Segments" },
    { id: "c2", type: "CPD Training Workshops", spend: 6500, pipeline: 52000, roi: 700, leads: 14, segment: "Solo Audiologists" },
    { id: "c3", type: "Trade Shows (EUHA/DAHA)", spend: 18000, pipeline: 86000, roi: 378, leads: 11, segment: "Purchasing Associations" },
    { id: "c4", type: "Digital Campaigns", spend: 4200, pipeline: 28000, roi: 567, leads: 22, segment: "Solo Audiologists" },
    { id: "c5", type: "Partner Webinars", spend: 2800, pipeline: 19000, roi: 579, leads: 6, segment: "Hearing Centers" }
];

const WSA_TOP_REPS = [
    { id: "r1", name: "Sonic Vance", territory: "Denmark", revenue: 890000, target: 900000, attainment: 99, visits: 42, deals: 6 },
    { id: "r2", name: "Ida Thomsen", territory: "Sweden", revenue: 612000, target: 650000, attainment: 94, visits: 38, deals: 8 },
    { id: "r3", name: "Erik Lindberg", territory: "Norway", revenue: 445000, target: 480000, attainment: 93, visits: 31, deals: 5 }
];

const WSA_PIPELINE_ALERTS = [
    { id: "a1", type: "warning", message: "3 devices at Dansk Hørecenter with health score <75 — replacement bundle opportunity DKK 44K", action: "Review Now" },
    { id: "a2", type: "alert", message: "Esbjerg go-live Jun 15 — DKK 156K ARR at stake if training not completed", action: "Confirm Training" },
    { id: "a3", type: "info", message: "Andersen Audiologi service contract renewal Nov 2026 — upsell to Premium tier", action: "Prep Renewal" },
    { id: "a4", type: "info", message: "Dansk Hørecenter master agreement DKK 890K — 2027 expansion discussion pending", action: "Plan Expansion" }
];

const WSA_TOTAL_REVENUE = 1660000;
const WSA_TOTAL_TARGET = 1665000;
const WSA_REACTIVATION_SIGNALS = 2;
const WSA_EXPIRING_CONTRACTS = 1;

export default class AntechSalesManagerDashboard extends LightningElement {
    currentUserId = Id;

    get _isSonic() {
        return this.currentUserId === SONIC_ID;
    }

    get segments() {
        return this._isSonic ? WSA_SEGMENT_DATA : SEGMENT_DATA;
    }

    get campaignRoi() {
        return this._isSonic ? WSA_CAMPAIGN_ROI : CAMPAIGN_ROI;
    }

    get reps() {
        return this._isSonic ? WSA_TOP_REPS : TOP_REPS;
    }

    get alerts() {
        return this._isSonic ? WSA_PIPELINE_ALERTS : PIPELINE_ALERTS;
    }

    get totalRevenue() { return this._isSonic ? WSA_TOTAL_REVENUE : TOTAL_REVENUE; }
    get totalTarget() { return this._isSonic ? WSA_TOTAL_TARGET : TOTAL_TARGET; }

    get attainmentPercent() {
        return Math.round((this.totalRevenue / this.totalTarget) * 100);
    }

    get attainmentLabel() {
        return `${this.attainmentPercent}%`;
    }

    get reactivationSignals() { return this._isSonic ? WSA_REACTIVATION_SIGNALS : REACTIVATION_SIGNALS; }
    get expiringContracts() { return this._isSonic ? WSA_EXPIRING_CONTRACTS : EXPIRING_CONTRACTS; }

    get _currencySymbol() {
        return this._isSonic ? "DKK " : "€";
    }

    get segmentRows() {
        const sym = this._currencySymbol;
        return this.segments.map(s => ({
            ...s,
            attainment: Math.round((s.revenue / s.target) * 100),
            progressPercent: Math.min(Math.round((s.revenue / s.target) * 100), 100),
            attainmentClass: s.revenue >= s.target ? "attainment attainment_above" : "attainment attainment_below",
            revenueFormatted: `${sym}${(s.revenue / 1000).toFixed(0)}K`,
            targetFormatted: `${sym}${(s.target / 1000).toFixed(0)}K`,
            dotStyle: `background-color:${s.color};width:10px;height:10px;border-radius:50%;display:inline-block;`
        }));
    }

    get campaignRows() {
        const sym = this._currencySymbol;
        return this.campaignRoi.map(c => ({
            ...c,
            roiClass: c.roi >= 500 ? "roi-badge roi-badge_high" : c.roi >= 300 ? "roi-badge roi-badge_mid" : "roi-badge roi-badge_low",
            roiLabel: `${c.roi}%`,
            spendFormatted: `${sym}${(c.spend / 1000).toFixed(1)}K`,
            pipelineFormatted: `${sym}${(c.pipeline / 1000).toFixed(0)}K`
        }));
    }

    get repRows() {
        const sym = this._currencySymbol;
        return this.reps.map(r => ({
            ...r,
            attainmentClass: r.attainment >= 100 ? "rep-attainment rep-attainment_above" : "rep-attainment rep-attainment_below",
            attainmentLabel: `${r.attainment}%`,
            revenueFormatted: `${sym}${(r.revenue / 1000).toFixed(0)}K`
        }));
    }

    get alertItems() {
        return this.alerts.map(a => ({
            ...a,
            iconName: a.type === "alert" ? "utility:error" : a.type === "warning" ? "utility:warning" : "utility:info",
            rowClass: `alert-row alert-row_${a.type}`
        }));
    }
}
