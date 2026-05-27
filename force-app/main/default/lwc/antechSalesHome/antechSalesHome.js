import { LightningElement, wire } from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getTodayVisits from "@salesforce/apex/AntechVisitPlannerCtrl.getTodayVisits";
import Id from "@salesforce/user/Id";

const SONIC_ID = "005J9000002BPqKIAW";

// May 22 — full Munich field day for Anto
const TODAY_VISITS = [
    {
        id: "v1",
        time: "08:30",
        account: "Andreas Mertel",
        location: "Schleißheimer Str. 5, München",
        signal: "Reactivation",
        detail: "Webinar Apr 28 — first activity in 8 months. Device 10 years old. Bring ROI calc.",
        accountId: "001J900000NyXwQIAV"
    },
    {
        id: "v2",
        time: "09:30",
        account: "Veterinarian Practice Dr. Gruber",
        location: "Schleißheimer Str. 68, München",
        signal: "Upsell",
        detail: "7-year-old equipment. No imaging product. White Space Score 82. High upsell potential.",
        accountId: "001J900000K0bzfIAB"
    },
    {
        id: "v3",
        time: "11:00",
        account: "Animal Clinic at the English Garden",
        location: "Veterinarstrasse 6, Munich",
        signal: "Contract Renewal",
        detail: "Service contract expires Oct 2026. Discuss renewal + equipment refresh.",
        accountId: "001J900000K0bzpIAB"
    },
    {
        id: "v4",
        time: "12:30",
        account: "VetGroup Süd - München Schwabing",
        location: "Leopoldstraße 48, München",
        signal: "Upsell",
        detail: "Top spend location. DR X-Ray upsell proposal ready.",
        accountId: "001J900000K02IhIAJ"
    },
    {
        id: "v5",
        time: "14:00",
        account: "VetGroup Süd - München Maxvorstadt",
        location: "Theresienstraße 2, München",
        signal: "Renewal",
        detail: "Service contract due Sep 2026. VetOS Enterprise proposal.",
        accountId: "001J900000K02IXIAZ"
    },
    {
        id: "v6",
        time: "15:30",
        account: "VetGroup Süd - München Neuhausen",
        location: "Nymphenburger Str. 86, München",
        signal: "80 days live",
        detail: "Onboarding check. Confirm training completion.",
        accountId: "001J900000K02JGIAZ"
    },
    {
        id: "v7",
        time: "17:00",
        account: "VetGroup Süd - München Pasing",
        location: "Pasinger Markt 4, München",
        signal: "Delayed",
        detail: "Rollout stalled 22 days. Assign deputy, schedule training.",
        accountId: "001J900000K02JLIAZ"
    }
];

const OPEN_TASKS = [
    {
        id: "t0",
        priority: "high",
        subject: "Re-Engagement Follow-up: Andreas Mertel — Webinar attendance detected, no purchase in 12+ months",
        account: "Mobile Veterinarian Practice Andreas Mertel",
        due: "Today",
        accountId: "001J900000NyXwQIAV",
        done: false
    },
    {
        id: "t1",
        priority: "high",
        subject: "Prepare ROI calculation — DR X-Ray System",
        account: "Andreas Mertel",
        due: "Today",
        accountId: "001J900000NyXwQIAV",
        done: false
    },
    {
        id: "t2",
        priority: "high",
        subject: "Escalate rollout: München Pasing — stalled 22 days",
        account: "VetGroup Süd - München Pasing",
        due: "Today",
        accountId: "001J900000K02JLIAZ",
        done: false
    },
    {
        id: "t3",
        priority: "high",
        subject: "Compliance review: München Bogenhausen — Maverick Spend",
        account: "VetGroup Süd - München Bogenhausen",
        due: "Today",
        accountId: "001J900000K02IZIAZ",
        done: false
    },
    {
        id: "t3b",
        priority: "high",
        subject: "Sample quality alert: München Bogenhausen — 4 low-volume flags, training offer sent",
        account: "VetGroup Süd - München Bogenhausen",
        due: "Today",
        accountId: "001J900000K02IZIAZ",
        done: false
    },
    {
        id: "t4",
        priority: "normal",
        subject: "Submit VetOS Enterprise proposal — München Maxvorstadt",
        account: "VetGroup Süd - München Maxvorstadt",
        due: "Fri May 22",
        accountId: "001J900000K02IXIAZ",
        done: false
    },
    {
        id: "t5",
        priority: "normal",
        subject: "Follow-up email after Mertel visit",
        account: "Andreas Mertel",
        due: "Fri May 22",
        accountId: "001J900000NyXwQIAV",
        done: false
    }
];

const WSA_VISITS = [
    {
        id: "v1",
        time: "08:30",
        account: "Andersen Audiologi",
        location: "Nørrebrogade 42, København",
        signal: "Upsell",
        detail: "SmartRIC demo requested. 3-year product refresh cycle. Bring trial units and ROI comparison.",
        accountId: "001J900000K1RT9IAN"
    },
    {
        id: "v2",
        time: "10:00",
        account: "Dansk Hørecenter — København City",
        location: "Strøget 28, København K",
        signal: "Device Health",
        detail: "3 devices with health score <75. Discuss replacement bundle + Q3 volume order.",
        accountId: "001J900000K1RTJIA3"
    },
    {
        id: "v3",
        time: "11:30",
        account: "Dansk Hørecenter Gruppen",
        location: "Amagerbrogade 100, København",
        signal: "Contract Review",
        detail: "Quarterly business review with Mette Nielsen. Discuss Esbjerg go-live + 2027 expansion.",
        accountId: "001J900000K1RTEIA3"
    },
    {
        id: "v4",
        time: "13:30",
        account: "Dansk Hørecenter — Aalborg",
        location: "Bispensgade 12, Aalborg",
        signal: "Compliance",
        detail: "Off-contract purchase flagged (DKK 14,200). Discuss with Camilla and resolve supplier issue.",
        accountId: "001J900000K1RTYIA3"
    },
    {
        id: "v5",
        time: "15:00",
        account: "Dansk Hørecenter — Esbjerg",
        location: "Kongensgade 44, Esbjerg",
        signal: "Rollout",
        detail: "Pre-go-live check. Confirm training schedule (Jun 2-6), fitting station delivery, Noah integration.",
        accountId: "001J900000K1RTdIAN"
    }
];

const WSA_TASKS = [
    {
        id: "t1",
        priority: "high",
        subject: "Prepare SmartRIC trial units for Andersen Audiologi visit",
        account: "Andersen Audiologi",
        due: "Today",
        accountId: "001J900000K1RT9IAN",
        detail: "Lars requested 2x SmartRIC demo units + ROI comparison sheet. Delivery confirmed."
    },
    {
        id: "t2",
        priority: "high",
        subject: "Review Aalborg compliance case #DHG-41 before visit",
        account: "Dansk Hørecenter — Aalborg",
        due: "Today",
        accountId: "001J900000K1RTYIA3",
        detail: "DKK 14,200 off-contract accessory purchase. Prepare talking points for Camilla."
    },
    {
        id: "t3",
        priority: "medium",
        subject: "Send Esbjerg training schedule to Frederik Mortensen",
        account: "Dansk Hørecenter — Esbjerg",
        due: "Tomorrow",
        accountId: "001J900000K1RTdIAN",
        detail: "3 audiologists need Noah System + fitting workflow training. Jun 2-6 slots."
    },
    {
        id: "t4",
        priority: "medium",
        subject: "Prepare 2027 expansion proposal for QBR with Mette",
        account: "Dansk Hørecenter Gruppen",
        due: "Tomorrow",
        accountId: "001J900000K1RTEIA3",
        detail: "Roskilde + Kolding locations. DKK 290K ARR. Need site survey data."
    },
    {
        id: "t5",
        priority: "low",
        subject: "Follow up: Andersen Audiologi service contract renewal (Nov 2026)",
        account: "Andersen Audiologi",
        due: "Jun 15",
        accountId: "001J900000K1RT9IAN",
        detail: "Contract value DKK 12,000/yr. Discuss upgrade to Premium tier with SmartRIC coverage."
    }
];

const KEY_ACCOUNTS = [
    {
        id: "a1",
        name: "Andreas Mertel",
        subtitle: "Mobile Veterinarian Practice · Munich",
        type: "Solo Practice",
        signal: "Reactivation",
        engagementScore: 75,
        kpi: "€38K Revenue",
        kpi2: "239 days since last order",
        accountId: "001J900000NyXwQIAV",
        hasLink: true,
        resetRatio: 56
    },
    {
        id: "a2",
        name: "Veterinarian Practice Dr. Gruber",
        subtitle: "Small Animal Practice · München Schwabing",
        type: "Solo Practice",
        signal: "Upsell",
        engagementScore: 63,
        kpi: "€14K Revenue",
        kpi2: "No imaging product",
        accountId: "001J900000K0bzfIAB",
        hasLink: true,
        resetRatio: 61
    },
    {
        id: "a3",
        name: "Animal Clinic at the English Garden",
        subtitle: "Specialist Clinic · München Maxvorstadt",
        type: "Small Practice",
        signal: "Contract Renewal",
        engagementScore: 58,
        kpi: "€22K Revenue",
        kpi2: "Contract: Oct 2026",
        accountId: "001J900000K0bzpIAB",
        hasLink: true,
        resetRatio: 88
    },
    {
        id: "a4",
        name: "Veterinarian Practice Westend",
        subtitle: "Mixed Practice · München Westend",
        type: "Solo Practice",
        signal: "Inactive",
        engagementScore: 28,
        kpi: "€8K Revenue",
        kpi2: "Last activity: Sep 2025",
        accountId: "001J900000K0bzkIAB",
        hasLink: true,
        resetRatio: null
    }
];

const WSA_KEY_ACCOUNTS = [
    {
        id: "a1",
        name: "Andersen Audiologi",
        subtitle: "Independent Audiologist · København Nørrebro",
        type: "Solo Practice",
        signal: "Upsell",
        engagementScore: 82,
        kpi: "DKK 145K Revenue",
        kpi2: "SmartRIC demo requested",
        accountId: "001J900000K1RT9IAN",
        hasLink: true,
        resetRatio: 48
    },
    {
        id: "a2",
        name: "Lyngby Høreklinik",
        subtitle: "Hearing Clinic · Lyngby",
        type: "Small Practice",
        signal: "Contract Renewal",
        engagementScore: 71,
        kpi: "DKK 98K Revenue",
        kpi2: "Contract: Dec 2026",
        accountId: "001J900000K1RTEIA3",
        hasLink: true,
        resetRatio: 42
    },
    {
        id: "a3",
        name: "Frederiksberg Audiologi",
        subtitle: "Hearing Specialist · Frederiksberg",
        type: "Solo Practice",
        signal: "Reactivation",
        engagementScore: 45,
        kpi: "DKK 62K Revenue",
        kpi2: "186 days since last order",
        accountId: "001J900000K1RTEIA3",
        hasLink: true,
        resetRatio: null
    },
    {
        id: "a4",
        name: "Helsingør Hørecenter",
        subtitle: "Hearing Clinic · Helsingør",
        type: "Small Practice",
        signal: "Device Health",
        engagementScore: 67,
        kpi: "DKK 112K Revenue",
        kpi2: "2 devices below threshold",
        accountId: "001J900000K1RTEIA3",
        hasLink: true,
        resetRatio: 38
    },
    {
        id: "a5",
        name: "Roskilde HøreCenter",
        subtitle: "Hearing Clinic · Roskilde",
        type: "Small Practice",
        signal: "Onboarding",
        engagementScore: 55,
        kpi: "DKK 61K Revenue",
        kpi2: "Go-live: 3 months ago",
        accountId: "001J900000K1RVkIAN",
        hasLink: true,
        resetRatio: 22
    }
];

export default class AntechSalesHome extends NavigationMixin(LightningElement) {
    currentUserId = Id;
    _wiredVisits;
    tasks = (Id === SONIC_ID ? WSA_TASKS : OPEN_TASKS).map(t => ({ ...t }));
    accounts = (Id === SONIC_ID ? WSA_KEY_ACCOUNTS : KEY_ACCOUNTS).map(a => {
        let resetLabel = null, resetClass = null;
        if (a.resetRatio != null) {
            const annualisedPct = Math.round((a.resetRatio / (new Date().getMonth() + 1)) * 12);
            if (annualisedPct >= 105) {
                resetLabel = `↑ ${annualisedPct}% of contracted volume — above target`;
                resetClass = 'reset-tag reset-tag_above';
            } else if (annualisedPct >= 90) {
                resetLabel = `≈ ${annualisedPct}% of contracted volume — on target`;
                resetClass = 'reset-tag reset-tag_on';
            } else {
                resetLabel = `↓ ${annualisedPct}% of contracted volume — below target`;
                resetClass = 'reset-tag reset-tag_below';
            }
        }
        return { ...a, resetLabel, resetClass };
    });

    get isSonic() {
        return this.currentUserId === SONIC_ID;
    }

    get pipelineValue() {
        return this.isSonic ? 1420000 : 94000;
    }

    get pipelineCurrency() {
        return this.isSonic ? "DKK" : "EUR";
    }

    get keyAccountsTitle() {
        return this.isSonic
            ? "My Key Accounts — Danish Hearing Clinics"
            : "My Key Accounts — Solo & Small Practices";
    }

    @wire(getTodayVisits)
    wiredTodayVisits(result) {
        this._wiredVisits = result;
    }

    get todayVisits() {
        if (this.currentUserId === SONIC_ID) {
            return WSA_VISITS.map(v => ({
                id: v.id,
                startTime: v.time,
                accountName: v.account,
                street: v.location,
                city: v.signal,
                description: v.detail,
                accountId: v.accountId
            }));
        }
        return this._wiredVisits?.data || [];
    }

    get visitsLoading() {
        if (this.currentUserId === SONIC_ID) return false;
        return !this._wiredVisits || (!this._wiredVisits.data && !this._wiredVisits.error);
    }

    get noVisitsToday() {
        return !this.visitsLoading && this.todayVisits.length === 0;
    }

    get visitCountLabel() {
        return String(this.todayVisits.length);
    }

    get openTasks() {
        return this.tasks
            .filter(t => !t.done)
            .map(t => ({
                ...t,
                priorityBarClass: `priority-bar priority-bar_${t.priority}`
            }));
    }

    get allTasksDone() {
        return this.tasks.every(t => t.done);
    }

    get greeting() {
        return this.currentUserId === SONIC_ID ? "Hello, Sonic!" : "Hello, Anto!";
    }

    get todayDate() {
        return new Date().toLocaleDateString("en-GB", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
    }

    navigateToAccount(evt) {
        const id = evt.currentTarget.dataset.id;
        if (!id) return;
        this[NavigationMixin.Navigate]({
            type: "standard__recordPage",
            attributes: { recordId: id, actionName: "view" }
        });
    }

    handleCompleteTask(evt) {
        const taskId = evt.currentTarget.dataset.id;
        this.tasks = this.tasks.map(t =>
            t.id === taskId ? { ...t, done: true } : t
        );
        this.dispatchEvent(new ShowToastEvent({
            title: "Task complete",
            message: "Task marked as done.",
            variant: "success"
        }));
    }

    navigateToNewTask() {
        this[NavigationMixin.Navigate]({
            type: "standard__objectPage",
            attributes: { objectApiName: "Task", actionName: "new" }
        });
    }
}
