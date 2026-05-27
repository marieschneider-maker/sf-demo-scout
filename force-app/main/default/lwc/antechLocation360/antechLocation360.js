import { LightningElement, api, wire } from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getLocationData from "@salesforce/apex/AntechLocation360Ctrl.getLocationData";

const MAXVORSTADT_ID = "001J900000K02IXIAZ";
const BOGENHAUSEN_ID = "001J900000K02IZIAZ";

const KOBENHAVN_ID = "001J900000K1RTJIA3";
const AARHUS_ID    = "001J900000K1RTOIA3";
const ESBJERG_ID   = "001J900000K1RTdIAN";

const DATA = {
    pasing: {
        locationName: "VetGroup Süd — München Pasing",
        parentGroup: "VetGroup Süd GmbH",
        contactName: "Ingrid Schwarz",
        contactTitle: "Location Manager",
        location: "München Pasing",
        practiceSize: "4 Vets, 8 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "Delayed",
        daysSinceWaveStart: 57,
        daysDelayed: 22,
        kpis: {
            annualSpend: 15000,
            groupAvgSpend: 24760,
            spendVsAvg: -39,
            equipmentAge: 4.2,
            trainingProgress: 25,
            lastVisitDaysAgo: 34,
            openCases: 1
        },
        actions: [
            {
                id: "a1",
                label: "Assign Deputy",
                variant: "neutral",
                icon: "utility:people",
                modalTitle: "Assign Deputy — München Pasing",
                modalBody: "Transfer installation responsibility from Ingrid Schwarz (on leave) to Dr. Florian Metz.\n\nField Service slot: May 22, 09:00.\nWave 4 project lead will be notified automatically.",
                confirmLabel: "Assign Deputy",
                toastTitle: "Deputy assigned",
                toastMessage: "Installation rescheduled for May 22 — Dr. Florian Metz set as contact."
            },
            {
                id: "a2",
                label: "Schedule Training",
                variant: "neutral",
                icon: "utility:education",
                modalTitle: "Schedule VetOS Training — München Pasing",
                modalBody: "Enrol 4 staff members for VetOS training: Dr. Ingrid Schwarz, Dr. Florian Metz, Lisa Brenner, Marco Huber.\n\nNext available slot: May 26–27.",
                confirmLabel: "Book Training",
                toastTitle: "Training scheduled",
                toastMessage: "May 26–27 — 4 staff members enrolled."
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Antech Catalyst One", category: "Lab Diagnostics", serial: "CAT-2022-07831", installed: "Mar 2022", age: "4.2 yrs", status: "operational", lastService: "Jan 2026" },
            { id: "e2", name: "Antech SediVue Dx", category: "Lab Diagnostics", serial: "SDV-2022-04219", installed: "Mar 2022", age: "4.2 yrs", status: "operational", lastService: "Jan 2026" },
            { id: "e3", name: "Antech DR X-Ray System", category: "Imaging", serial: "DRX-2022-11087", installed: "Sep 2023", age: "2.7 yrs", status: "operational", lastService: "Nov 2025" },
            { id: "e4", name: "VetOS Terminal", category: "Software", serial: "VOS-2026-00418", installed: "—", age: "—", status: "pending", lastService: "—" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "Mar 18", detail: "VetOS Terminal shipped, received at site" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "Mar 25", detail: "Network ports verified, power supply adequate" },
            { id: "r3", step: "Equipment installation", status: "blocked", date: "—", detail: "Blocked: Site manager Ingrid Schwarz on leave since Apr 19" },
            { id: "r4", step: "Staff training (Day 1)", status: "pending", date: "—", detail: "Depends on installation completion" },
            { id: "r5", step: "Staff training (Day 2)", status: "pending", date: "—", detail: "Advanced workflows, reporting setup" },
            { id: "r6", step: "VetOS activation & go-live", status: "pending", date: "—", detail: "Final configuration, data migration, go-live sign-off" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "pending", date: "—", detail: "Verify stability, resolve any issues, CSAT survey" }
        ],
        staffTraining: [
            { id: "s1", name: "Dr. Ingrid Schwarz", role: "Location Manager", status: "not-started", certification: "—" },
            { id: "s2", name: "Dr. Florian Metz", role: "Veterinarian", status: "not-started", certification: "—" },
            { id: "s3", name: "Lisa Brenner", role: "Vet Tech", status: "enrolled", certification: "Scheduled May 26" },
            { id: "s4", name: "Marco Huber", role: "Vet Tech", status: "enrolled", certification: "Scheduled May 26" }
        ],
        resetContract: {
            year: 2026,
            soll: 800,
            istYTD: 0,
            istRatio: 0,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [null, null, null, null, null, null, null, null, null, null, null, null]
        },
        openIssues: [
            { id: "i1", caseNumber: "CS-9012", subject: "Rollout stalled >14 days", priority: "High", status: "New", created: "May 11", owner: "Field Service Queue", rootCause: "Site manager on leave — no authorized person to approve installation" }
        ],
        timeline: [
            { id: "t1", date: "May 11", type: "alert", source: "Agentforce Alert", description: "Case auto-created: Rollout stalled >14 days", detail: "System detected installation blocked for 22 days. Escalated to Field Service." },
            { id: "t2", date: "May 5", type: "service", source: "Service Cloud", description: "Field Service visit cancelled — site manager unavailable", detail: "Technician arrived for installation. Site locked, no authorized contact on premises." },
            { id: "t3", date: "Apr 28", type: "internal", source: "Internal Note", description: "Ingrid Schwarz — leave extended to May 19", detail: "Original return date was May 5. HR confirmed extension. No deputy authorized for equipment sign-off." },
            { id: "t4", date: "Apr 19", type: "internal", source: "Internal Note", description: "Ingrid Schwarz — medical leave started", detail: "Expected return: May 5. Installation appointment postponed." },
            { id: "t5", date: "Mar 25", type: "rollout", source: "Rollout Tracker", description: "Site survey complete — München Pasing ready for installation", detail: "Network: OK. Power: OK. Space: OK. Installation scheduled for Apr 8." },
            { id: "t6", date: "Mar 18", type: "rollout", source: "Rollout Tracker", description: "VetOS Terminal delivered to München Pasing", detail: "Equipment received and stored on-site. Serial: VOS-2026-00418." },
            { id: "t7", date: "Mar 15", type: "executive", source: "Wave 4 Kick-off", description: "München Pasing included in Wave 4 rollout", detail: "Target go-live: May 2026. Assigned to Field Service team München." },
            { id: "t8", date: "Feb 10", type: "sales", source: "Sales Cloud", description: "Account review: spend below group average", detail: "€15K annual vs €24.7K avg. Potential: lab diagnostics expansion after VetOS activation." },
            { id: "t9", date: "Jan 12", type: "service", source: "Service Cloud", description: "Catalyst One annual service completed", detail: "Firmware updated, calibration verified. Next service: Jan 2027." }
        ]
    },

    bogenhausen: {
        locationName: "VetGroup Süd — München Bogenhausen",
        parentGroup: "VetGroup Süd GmbH",
        contactName: "Dr. Stefan Lorenz",
        contactTitle: "Location Manager",
        location: "München Bogenhausen",
        practiceSize: "5 Vets, 11 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "Live",
        daysSinceWaveStart: 90,
        daysDelayed: 0,
        kpis: {
            annualSpend: 85000,
            groupAvgSpend: 24760,
            spendVsAvg: 243,
            equipmentAge: 1.4,
            trainingProgress: 100,
            lastVisitDaysAgo: 8,
            openCases: 1
        },
        actions: [
            {
                id: "a1",
                label: "Initiate Compliance Review",
                variant: "neutral",
                icon: "utility:warning",
                modalTitle: "Compliance Review — München Bogenhausen",
                modalBody: "Off-contract order detected: €2,100 — reagent kit from third-party supplier.\n\nProposed actions:\n• Initiate supplier discussion with location manager Dr. Lorenz\n• Enforce master agreement clause 4.2 (sole-supplier obligation)\n• Add to CFO report queue\n\nCase #FRc52 already created. Overall compliance rate: 96% — Target: 100%.",
                confirmLabel: "Open Case",
                toastTitle: "Compliance case opened",
                toastMessage: "München Bogenhausen — Case #FRc52 is being processed"
            },
            {
                id: "a2",
                label: "Propose Expansion",
                variant: "neutral",
                icon: "utility:opportunity",
                modalTitle: "Expansion Proposal — München Bogenhausen",
                modalBody: "München Bogenhausen is the top-spending location in the group (€85K/yr, Rank #1).\n\nWhite space:\n• VetOS Enterprise — €8,400/yr\n• Advanced Imaging Bundle — €12,000/yr\n• Service Contract upgrade — €4,200/yr\n\nEstimated potential: €24,600/yr additional.",
                confirmLabel: "Create Opportunity",
                toastTitle: "Opportunity created",
                toastMessage: "München Bogenhausen — Expansion Bundle — €24,600/yr potential"
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Antech Reference Lab Subscription", category: "Lab Diagnostics", serial: "ARL-2024-00312", installed: "Jan 2024", age: "1.4 yrs", status: "operational", lastService: "Dec 2025" },
            { id: "e2", name: "Blood Profile Panel Analyser", category: "Lab Diagnostics", serial: "BPA-2024-08812", installed: "Jan 2024", age: "1.4 yrs", status: "operational", lastService: "Dec 2025" },
            { id: "e3", name: "DR X-Ray System", category: "Imaging", serial: "DRX-2024-09201", installed: "Feb 2024", age: "1.3 yrs", status: "operational", lastService: "Jan 2026" },
            { id: "e4", name: "VetOS Terminal", category: "Software", serial: "VOS-2024-00511", installed: "Mar 2024", age: "1.2 yrs", status: "operational", lastService: "Mar 2026" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "Jan 10", detail: "All equipment received and inventoried" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "Jan 15", detail: "Network verified, all stations connected" },
            { id: "r3", step: "Equipment installation", status: "complete", date: "Jan 22", detail: "All devices installed and calibrated" },
            { id: "r4", step: "Staff training (Day 1)", status: "complete", date: "Feb 20", detail: "5/5 vets trained on all lab systems" },
            { id: "r5", step: "Staff training (Day 2)", status: "complete", date: "Feb 21", detail: "Advanced workflows, reporting setup" },
            { id: "r6", step: "VetOS activation & go-live", status: "complete", date: "Mar 1", detail: "Live — all data migrated, sign-off received" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "complete", date: "Mar 8", detail: "Stable. CSAT: 4.9/5. No open issues." }
        ],
        staffTraining: [
            { id: "s1", name: "Dr. Stefan Lorenz", role: "Location Manager", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s2", name: "Dr. Petra Winkler", role: "Veterinarian", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s3", name: "Dr. Lukas Bauer", role: "Veterinarian", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s4", name: "Kathrin Müller", role: "Vet Tech", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s5", name: "Jonas Schmidt", role: "Vet Tech", status: "complete", certification: "VetOS Certified Mar 2024" }
        ],
        resetContract: {
            year: 2026,
            soll: 2400,
            istYTD: 912,
            istRatio: 38,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [195, 188, 178, 182, 169, null, null, null, null, null, null, null]
        },
        openIssues: [
            { id: "i1", caseNumber: "CS-FRc52", subject: "Off-contract order detected — third-party reagent kit", priority: "High", status: "New", created: "May 5", owner: "Compliance Queue", rootCause: "€2,100 purchase from MedVet GmbH — outside Antech master agreement" }
        ],
        timeline: [
            { id: "t1", date: "May 5", type: "alert", source: "Agentforce Alert", description: "Maverick spend detected — off-contract order €2,100", detail: "Procurement AI flagged purchase of reagent kit from MedVet GmbH. Violates master agreement clause 4.2. Case #FRc52 auto-created." },
            { id: "t2", date: "May 5", type: "sales", source: "Sales Cloud", description: "Field visit — expansion discussion with Dr. Lorenz", detail: "Dr. Lorenz interested in VetOS Enterprise upgrade. Advanced Imaging Bundle also discussed. Follow-up proposal planned." },
            { id: "t3", date: "Apr 10", type: "sales", source: "Sales Cloud", description: "Highest monthly spend: €7,800 — group record", detail: "Lab submission volume up 22% YoY. Reagent consumption above forecast." },
            { id: "t4", date: "Mar 8", type: "rollout", source: "Rollout Tracker", description: "Post-go-live check complete — CSAT 4.9/5", detail: "All systems stable. Highest CSAT score in Wave 3 rollout." },
            { id: "t5", date: "Mar 1", type: "rollout", source: "Rollout Tracker", description: "Wave 3 go-live — München Bogenhausen fully operational", detail: "All systems live. Data migration complete. First live orders placed same day." },
            { id: "t6", date: "Jan 22", type: "service", source: "Service Cloud", description: "Equipment installation complete", detail: "All devices installed and calibrated in one day. No issues." },
            { id: "t7", date: "Jan 10", type: "rollout", source: "Rollout Tracker", description: "München Bogenhausen included in Wave 3 rollout", detail: "Target go-live: Mar 2024. Assigned to Field Service team München." }
        ]
    },

    maxvorstadt: {
        locationName: "VetGroup Süd — München Maxvorstadt",
        parentGroup: "VetGroup Süd GmbH",
        contactName: "Dr. Rainer Hartmann",
        contactTitle: "Chief Veterinarian",
        location: "München Maxvorstadt",
        practiceSize: "4 Vets, 10 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "Live",
        daysSinceWaveStart: 120,
        daysDelayed: 0,
        kpis: {
            annualSpend: 35000,
            groupAvgSpend: 24760,
            spendVsAvg: 41,
            equipmentAge: 2.1,
            trainingProgress: 100,
            lastVisitDaysAgo: 12,
            openCases: 0
        },
        actions: [
            {
                id: "a1",
                label: "Propose Upsell at Renewal",
                variant: "brand",
                icon: "utility:opportunity",
                modalTitle: "Upsell Proposal — München Maxvorstadt",
                modalBody: "München Maxvorstadt is a top performer (€35K/yr, Rank #1).\n\nWhite space:\n• VetOS Enterprise — €8,400/yr (Dr. Hartmann expressed interest)\n• Service Contract — €3,600/yr (equipment <3 years old, premium contract recommended)\n\nEstimated potential: €12,000/yr",
                confirmLabel: "Create Opportunity",
                toastTitle: "Opportunity created",
                toastMessage: "München Maxvorstadt — VetOS Enterprise + Service Contract — €12,000/yr",
                opportunityId: "006J900000AVP5EIAX"
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Antech Catalyst One", category: "Lab Diagnostics", serial: "CAT-2024-11203", installed: "Jan 2024", age: "1.3 yrs", status: "operational", lastService: "Dec 2025" },
            { id: "e2", name: "Antech Hematology Dx", category: "Lab Diagnostics", serial: "HEM-2024-08841", installed: "Jan 2024", age: "1.3 yrs", status: "operational", lastService: "Dec 2025" },
            { id: "e3", name: "DR X-Ray System", category: "Imaging", serial: "DRX-2024-05519", installed: "Jan 2024", age: "1.3 yrs", status: "operational", lastService: "Dec 2025" },
            { id: "e4", name: "VetOS Terminal", category: "Software", serial: "—", installed: "—", age: "—", status: "not-installed", lastService: "—" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "Jan 8", detail: "All equipment received and inventoried" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "Jan 12", detail: "Network verified, all stations connected" },
            { id: "r3", step: "Equipment installation", status: "complete", date: "Jan 18", detail: "All 3 devices installed and calibrated" },
            { id: "r4", step: "Staff training (Day 1)", status: "complete", date: "Mar 10", detail: "4/4 vets trained on Catalyst + Hematology Dx" },
            { id: "r5", step: "Staff training (Day 2)", status: "complete", date: "Mar 11", detail: "Advanced workflows, reporting setup" },
            { id: "r6", step: "VetOS activation & go-live", status: "complete", date: "Feb 28", detail: "Live — all data migrated, sign-off received" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "complete", date: "Mar 7", detail: "Stable. CSAT: 4.8/5. No open issues." }
        ],
        staffTraining: [
            { id: "s1", name: "Dr. Rainer Hartmann", role: "Chief Veterinarian", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s2", name: "Dr. Anna Bremer", role: "Veterinarian", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s3", name: "Lisa König", role: "Vet Tech", status: "complete", certification: "VetOS Certified Mar 2024" },
            { id: "s4", name: "Marco Schulte", role: "Vet Tech", status: "complete", certification: "VetOS Certified Mar 2024" }
        ],
        resetContract: {
            year: 2026,
            soll: 1800,
            istYTD: 610,
            istRatio: 34,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [118, 125, 122, 131, 114, null, null, null, null, null, null, null]
        },
        openIssues: [],
        timeline: [
            { id: "t1", date: "May 1", type: "sales", source: "Sales Cloud", description: "Field visit — Dr. Hartmann expressed interest in VetOS", detail: "Dr. Hartmann asked about VetOS after seeing it at München Altstadt. Recommended follow-up with proposal." },
            { id: "t2", date: "Apr 15", type: "sales", source: "Sales Cloud", description: "Highest monthly spend: €3,200 — 12% above average", detail: "Reagent orders up. Lab submission volume increased 18% YoY." },
            { id: "t3", date: "Mar 10", type: "rollout", source: "Rollout Tracker", description: "Training completed — all 4 vets certified on Catalyst + Hematology Dx", detail: "CSAT: 4.8/5. Staff confident on all devices." },
            { id: "t4", date: "Feb 28", type: "rollout", source: "Rollout Tracker", description: "Wave 2 go-live — München Maxvorstadt fully operational", detail: "All systems live. Data migration complete. First live orders placed same day." },
            { id: "t5", date: "Jan 18", type: "service", source: "Service Cloud", description: "Equipment installation complete", detail: "Catalyst One, Antech Hematology Dx, DR X-Ray — all installed and calibrated in one day." },
            { id: "t6", date: "Jan 8", type: "rollout", source: "Rollout Tracker", description: "München Maxvorstadt included in Wave 2 rollout", detail: "Target go-live: Feb 2024. Assigned to Field Service team München." }
        ]
    },

    // ── WSA / Dansk Hørecenter locations ─────────────────────────────────────

    kobenhavn: {
        locationName: "Dansk Hørecenter — København City",
        parentGroup: "Dansk Hørecenter Gruppen",
        contactName: "Jonas Kristensen",
        contactTitle: "Location Manager",
        location: "København K",
        practiceSize: "3 Audiologists, 5 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "Live",
        daysSinceWaveStart: 410,
        daysDelayed: 0,
        kpis: {
            annualSpend: 220000,
            groupAvgSpend: 178000,
            spendVsAvg: 24,
            equipmentAge: 2.1,
            trainingProgress: 100,
            lastVisitDaysAgo: 12,
            openCases: 1
        },
        actions: [
            {
                id: "a1",
                label: "Schedule Training",
                variant: "neutral",
                icon: "utility:education",
                modalTitle: "Schedule Training — København City",
                modalBody: "Advanced fitting module: Signia IX.\n\nEnrol: Jonas Kristensen, Anna Berg, Peter Holm.\nNext available slot: Jun 9–10.",
                confirmLabel: "Book Training",
                toastTitle: "Training scheduled",
                toastMessage: "København City — Signia IX advanced fitting — Jun 9–10."
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Signia Pure Charge&Go IX", category: "Hearing Instruments", serial: "SIG-2024-10011", installed: "Apr 2024", age: "2.1 yrs", status: "operational", lastService: "Nov 2025" },
            { id: "e2", name: "Signia Pure Charge&Go IX", category: "Hearing Instruments", serial: "SIG-2024-10012", installed: "Apr 2024", age: "2.1 yrs", status: "operational", lastService: "Nov 2025" },
            { id: "e3", name: "Widex Moment Sheer 440", category: "Hearing Instruments", serial: "WID-2024-20031", installed: "Apr 2024", age: "2.1 yrs", status: "operational", lastService: "Oct 2025" },
            { id: "e4", name: "Signia Silk IX", category: "Hearing Instruments", serial: "SIG-2024-30044", installed: "Apr 2024", age: "2.1 yrs", status: "operational", lastService: "Oct 2025" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "Apr 2024", detail: "All devices received and inventoried" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "Apr 2024", detail: "Network and fitting station setup verified" },
            { id: "r3", step: "Equipment installation", status: "complete", date: "Apr 2024", detail: "All devices installed and calibrated" },
            { id: "r4", step: "Staff training (Day 1)", status: "complete", date: "May 2024", detail: "3/3 audiologists trained on all systems" },
            { id: "r5", step: "Staff training (Day 2)", status: "complete", date: "May 2024", detail: "Advanced fitting workflows completed" },
            { id: "r6", step: "Platform activation & go-live", status: "complete", date: "May 2024", detail: "Live — all configurations applied, sign-off received" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "complete", date: "May 2024", detail: "Stable. CSAT: 4.7/5. No open issues." }
        ],
        staffTraining: [
            { id: "s1", name: "Jonas Kristensen", role: "Location Manager", status: "complete", certification: "Certified May 2024" },
            { id: "s2", name: "Anna Berg", role: "Audiologist", status: "complete", certification: "Certified May 2024" },
            { id: "s3", name: "Peter Holm", role: "Audiologist", status: "complete", certification: "Certified May 2024" }
        ],
        resetContract: {
            year: 2026,
            soll: 220000,
            istYTD: 102000,
            istRatio: 46,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [18000, 19500, 21000, 22000, 21500, null, null, null, null, null, null, null]
        },
        openIssues: [
            { id: "i1", caseNumber: "CS-DHC-0041", subject: "3 devices below health threshold — replacement recommended", priority: "Medium", status: "New", created: "May 20", owner: "Account Queue", rootCause: "Devices approaching end-of-life (2.1 yrs). Health score < 75 on 3 units." }
        ],
        timeline: [
            { id: "t1", date: "May 20", type: "alert", source: "Agentforce Alert", description: "Device health alert — 3 units below threshold", detail: "Automated health check flagged Signia Pure #2, Widex Moment Sheer 440, and Signia Silk IX below health score 75. Replacement bundle recommended." },
            { id: "t2", date: "May 14", type: "sales", source: "Sales Cloud", description: "Field visit — Jonas Kristensen, expansion discussion", detail: "Jonas interested in Signia IX advanced fitting module. Training follow-up planned for June." },
            { id: "t3", date: "Apr 10", type: "sales", source: "Sales Cloud", description: "Top-performing location — €22K spend this month", detail: "Highest monthly spend in group. Lab submission volume up 18% YoY." },
            { id: "t4", date: "May 2024", type: "rollout", source: "Rollout Tracker", description: "Post-go-live check complete — CSAT 4.7/5", detail: "All systems stable. No open issues." },
            { id: "t5", date: "May 2024", type: "rollout", source: "Rollout Tracker", description: "Go-live — København City fully operational", detail: "All systems live. First fittings completed same day." },
            { id: "t6", date: "Apr 2024", type: "rollout", source: "Rollout Tracker", description: "Copenhagen City included in Wave 1 rollout", detail: "Target go-live: May 2024. Assigned to Field Service team Copenhagen." }
        ]
    },

    aarhus: {
        locationName: "Dansk Hørecenter — Aarhus",
        parentGroup: "Dansk Hørecenter Gruppen",
        contactName: "Sofie Larsen",
        contactTitle: "Lead Audiologist",
        location: "Aarhus C",
        practiceSize: "2 Audiologists, 4 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "Live",
        daysSinceWaveStart: 300,
        daysDelayed: 0,
        kpis: {
            annualSpend: 185000,
            groupAvgSpend: 178000,
            spendVsAvg: 4,
            equipmentAge: 1.8,
            trainingProgress: 100,
            lastVisitDaysAgo: 19,
            openCases: 0
        },
        actions: [
            {
                id: "a1",
                label: "Schedule Visit",
                variant: "neutral",
                icon: "utility:date_time",
                modalTitle: "Schedule Visit — Aarhus",
                modalBody: "Quarterly check-in due for Aarhus location.\n\nContact: Sofie Larsen (Lead Audiologist).\nSuggested slot: Jun 3, 10:00.\nAgenda: device health review, pipeline discussion, training update.",
                confirmLabel: "Book Visit",
                toastTitle: "Visit scheduled",
                toastMessage: "Aarhus — Quarterly check-in booked for Jun 3."
            },
            {
                id: "a2",
                label: "Review Device Health",
                variant: "neutral",
                icon: "utility:health",
                modalTitle: "Device Health Review — Aarhus",
                modalBody: "1 device is at health score 64:\n• Widex SmartRIC (serial WID-2024-40021)\n\nRecommended action: schedule preventive service or initiate replacement assessment.\nService team will be notified automatically.",
                confirmLabel: "Initiate Review",
                toastTitle: "Device health review initiated",
                toastMessage: "Aarhus — Widex SmartRIC flagged for service review."
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Widex SmartRIC", category: "Hearing Instruments", serial: "WID-2024-40021", installed: "Aug 2024", age: "1.8 yrs", status: "operational", lastService: "Jan 2026" },
            { id: "e2", name: "Signia Pure Charge&Go IX", category: "Hearing Instruments", serial: "SIG-2024-50033", installed: "Aug 2024", age: "1.8 yrs", status: "operational", lastService: "Jan 2026" },
            { id: "e3", name: "Widex Moment Sheer 440", category: "Hearing Instruments", serial: "WID-2024-60044", installed: "Aug 2024", age: "1.8 yrs", status: "operational", lastService: "Jan 2026" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "Aug 2024", detail: "All devices received and inventoried" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "Aug 2024", detail: "Fitting station setup verified" },
            { id: "r3", step: "Equipment installation", status: "complete", date: "Aug 2024", detail: "All devices installed and calibrated" },
            { id: "r4", step: "Staff training (Day 1)", status: "complete", date: "Sep 2024", detail: "2/2 audiologists trained" },
            { id: "r5", step: "Staff training (Day 2)", status: "complete", date: "Sep 2024", detail: "Advanced fitting workflows completed" },
            { id: "r6", step: "Platform activation & go-live", status: "complete", date: "Sep 2024", detail: "Live — all configurations applied" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "complete", date: "Sep 2024", detail: "Stable. CSAT: 4.8/5. No open issues." }
        ],
        staffTraining: [
            { id: "s1", name: "Sofie Larsen", role: "Lead Audiologist", status: "complete", certification: "Certified Sep 2024" },
            { id: "s2", name: "Henrik Dam", role: "Audiologist", status: "complete", certification: "Certified Sep 2024" }
        ],
        resetContract: {
            year: 2026,
            soll: 180000,
            istYTD: 88000,
            istRatio: 49,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [16000, 17500, 18000, 18500, 18000, null, null, null, null, null, null, null]
        },
        openIssues: [],
        timeline: [
            { id: "t1", date: "May 7", type: "alert", source: "Agentforce Alert", description: "Device health flag — Widex SmartRIC at health score 64", detail: "Automated check detected below-threshold health on WID-2024-40021. Preventive service recommended." },
            { id: "t2", date: "May 2", type: "sales", source: "Sales Cloud", description: "Field visit — quarterly review with Sofie Larsen", detail: "Good engagement. Sofie happy with platform. No immediate issues. Next visit due Jun." },
            { id: "t3", date: "Apr 18", type: "sales", source: "Sales Cloud", description: "Monthly spend on track — €18,500", detail: "On-pace with contracted volume. 4% above group average." },
            { id: "t4", date: "Sep 2024", type: "rollout", source: "Rollout Tracker", description: "Post-go-live check complete — CSAT 4.8/5", detail: "All systems stable. No open issues." },
            { id: "t5", date: "Sep 2024", type: "rollout", source: "Rollout Tracker", description: "Go-live — Aarhus fully operational", detail: "All systems live." },
            { id: "t6", date: "Aug 2024", type: "rollout", source: "Rollout Tracker", description: "Aarhus included in Wave 2 rollout", detail: "Target go-live: Sep 2024. Assigned to Field Service team Jutland." }
        ]
    },

    esbjerg: {
        locationName: "Dansk Hørecenter — Esbjerg",
        parentGroup: "Dansk Hørecenter Gruppen",
        contactName: "Frederik Mortensen",
        contactTitle: "Location Manager",
        location: "Esbjerg",
        practiceSize: "3 Audiologists, 4 Staff",
        customerSegment: "Clinic Chain",
        rolloutStatus: "In Progress",
        daysSinceWaveStart: 21,
        daysDelayed: 0,
        kpis: {
            annualSpend: 0,
            groupAvgSpend: 178000,
            spendVsAvg: -100,
            equipmentAge: 0,
            trainingProgress: 40,
            lastVisitDaysAgo: 5,
            openCases: 0
        },
        actions: [
            {
                id: "a1",
                label: "Confirm Training Schedule",
                variant: "brand",
                icon: "utility:education",
                modalTitle: "Confirm Training Schedule — Esbjerg",
                modalBody: "Training window: Jun 2–6.\n\nEnrol 3 audiologists:\n• Frederik Mortensen — Jun 2\n• Katrine Bech — Jun 2\n• Oliver Juhl — Jun 4\n\nTrainer will be notified and calendar invites sent automatically.",
                confirmLabel: "Confirm Schedule",
                toastTitle: "Training schedule confirmed",
                toastMessage: "Esbjerg — Jun 2–6 training confirmed for 3 audiologists."
            },
            {
                id: "a2",
                label: "Schedule Go-Live",
                variant: "neutral",
                icon: "utility:rocket",
                modalTitle: "Schedule Go-Live — Esbjerg",
                modalBody: "Target go-live: Jun 15.\n\nPre-requisites:\n• Training completion (Jun 2–6)\n• Final device activation checklist\n• Data migration sign-off by Frederik Mortensen\n\nField Service team will be notified to confirm the Jun 15 slot.",
                confirmLabel: "Schedule Go-Live",
                toastTitle: "Go-live scheduled",
                toastMessage: "Esbjerg — Go-live set for Jun 15. Field Service notified."
            }
        ],
        equipmentInventory: [
            { id: "e1", name: "Widex Moment Sheer 440", category: "Hearing Instruments", serial: "WID-2026-70011", installed: "May 2026", age: "—", status: "operational", lastService: "—" },
            { id: "e2", name: "Signia Pure Charge&Go IX", category: "Hearing Instruments", serial: "SIG-2026-80022", installed: "May 2026", age: "—", status: "operational", lastService: "—" }
        ],
        rolloutChecklist: [
            { id: "r1", step: "Equipment delivery", status: "complete", date: "May 10", detail: "Both devices received and inventoried" },
            { id: "r2", step: "Site survey & network prep", status: "complete", date: "May 14", detail: "Fitting station setup verified, network confirmed" },
            { id: "r3", step: "Equipment installation", status: "complete", date: "May 22", detail: "Both devices installed on-site" },
            { id: "r4", step: "Staff training (Day 1)", status: "pending", date: "Jun 2", detail: "Frederik Mortensen & Katrine Bech — scheduled Jun 2" },
            { id: "r5", step: "Staff training (Day 2)", status: "pending", date: "Jun 4", detail: "Oliver Juhl — scheduled Jun 4; advanced workflows Jun 5–6" },
            { id: "r6", step: "Platform activation & go-live", status: "pending", date: "Jun 15", detail: "Target go-live pending training completion and sign-off" },
            { id: "r7", step: "Post-go-live check (Day 7)", status: "pending", date: "—", detail: "Scheduled 7 days after go-live" }
        ],
        staffTraining: [
            { id: "s1", name: "Frederik Mortensen", role: "Location Manager", status: "enrolled", certification: "Scheduled Jun 2" },
            { id: "s2", name: "Katrine Bech", role: "Audiologist", status: "enrolled", certification: "Scheduled Jun 2" },
            { id: "s3", name: "Oliver Juhl", role: "Audiologist", status: "enrolled", certification: "Scheduled Jun 4" }
        ],
        resetContract: {
            year: 2026,
            soll: 180000,
            istYTD: 0,
            istRatio: 0,
            monthLabels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            monthly: [null, null, null, null, null, null, null, null, null, null, null, null]
        },
        openIssues: [],
        timeline: [
            { id: "t1", date: "May 22", type: "rollout", source: "Rollout Tracker", description: "Equipment installation complete — both devices on-site", detail: "Widex Moment Sheer 440 and Signia Pure Charge&Go IX installed and ready for activation." },
            { id: "t2", date: "May 14", type: "rollout", source: "Rollout Tracker", description: "Site survey complete — Esbjerg ready for installation", detail: "Network: OK. Power: OK. Fitting station: OK." },
            { id: "t3", date: "May 10", type: "rollout", source: "Rollout Tracker", description: "Equipment delivered to Esbjerg", detail: "Both devices received and stored on-site. Serials logged." },
            { id: "t4", date: "May 6", type: "service", source: "Service Cloud", description: "Pre-rollout visit — Frederik Mortensen briefed", detail: "Rollout plan confirmed with location manager. Training dates agreed: Jun 2–6. Go-live target: Jun 15." },
            { id: "t5", date: "May 6", type: "rollout", source: "Rollout Tracker", description: "Esbjerg included in Wave 3 rollout", detail: "Target go-live: Jun 15. Assigned to Field Service team Southwest Denmark." }
        ]
    }
};

export default class AntechLocation360 extends NavigationMixin(LightningElement) {
    @api recordId;

    _expandedItems = {};
    showModal = false;
    _activeAction = null;
    _locationData;

    @wire(getLocationData, { accountId: "$recordId" })
    wiredLocationData(result) {
        this._locationData = result;
    }

    get loc() {
        if (this.recordId === MAXVORSTADT_ID) return DATA.maxvorstadt;
        if (this.recordId === BOGENHAUSEN_ID) return DATA.bogenhausen;
        if (this.recordId === KOBENHAVN_ID)   return DATA.kobenhavn;
        if (this.recordId === AARHUS_ID)      return DATA.aarhus;
        if (this.recordId === ESBJERG_ID)     return DATA.esbjerg;
        return DATA.pasing;
    }

    get resetKpi() {
        const rc = this.loc.resetContract;
        if (!rc || rc.istRatio == null) return null;
        const m = new Date().getMonth() + 1;
        const pct = Math.round((rc.istRatio / m) * 12);
        const arrow = pct >= 105 ? '↑' : pct >= 90 ? '≈' : '↓';
        const css = pct >= 105 ? 'reset-kpi reset-kpi_above' : pct >= 90 ? 'reset-kpi reset-kpi_on' : 'reset-kpi reset-kpi_below';
        return { pct, label: `${arrow} ${pct}% of contracted volume`, css };
    }

    get isMaxvorstadt() {
        return this.recordId === MAXVORSTADT_ID;
    }

    get openCasesLabel() {
        const n = this.loc.kpis.openCases;
        return n === 1 ? "1 Open Case" : `${n} Open Cases`;
    }

    get spendVsAvgClass() {
        return this.loc.kpis.spendVsAvg < 0 ? "metric-delta metric-delta_negative" : "metric-delta metric-delta_positive";
    }

    get spendVsAvgLabel() {
        return `${this.loc.kpis.spendVsAvg > 0 ? "+" : ""}${this.loc.kpis.spendVsAvg}% vs avg`;
    }

    get trainingBadgeClass() {
        return this.loc.kpis.trainingProgress === 100 ? "metric-tile metric-tile_success" : "metric-tile metric-tile_warn";
    }

    get openCasesClass() {
        return this.loc.kpis.openCases > 0 ? "metric-tile metric-tile_alert" : "metric-tile metric-tile_success";
    }

    get equipmentItems() {
        return this.loc.equipmentInventory.map(eq => ({
            ...eq,
            statusClass: `eq-status eq-status_${eq.status}`
        }));
    }

    get checklistItems() {
        return this.loc.rolloutChecklist.map(item => ({
            ...item,
            iconName: item.status === "complete" ? "utility:check" : item.status === "blocked" ? "utility:ban" : "utility:clock",
            rowClass: `checklist-row checklist-row_${item.status}`,
            statusLabel: item.status === "complete" ? "Done" : item.status === "blocked" ? "Blocked" : "Pending",
            expanded: !!this._expandedItems[item.id],
            expandIcon: this._expandedItems[item.id] ? "utility:chevrondown" : "utility:chevronright"
        }));
    }

    get staffItems() {
        return this.loc.staffTraining.map(s => ({
            ...s,
            statusClass: `train-status train-status_${s.status}`
        }));
    }

    get timelineItems() {
        return this.loc.timeline.map(item => ({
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

    handleToggleExpand(evt) {
        const id = evt.currentTarget.dataset.id;
        this._expandedItems = { ...this._expandedItems, [id]: !this._expandedItems[id] };
    }

    handleActionClick(evt) {
        const actionId = evt.currentTarget.dataset.actionId;
        this._activeAction = this.loc.actions.find(a => a.id === actionId);
        this.showModal = true;
    }

    handleModalConfirm() {
        this.showModal = false;
        const action = this._activeAction;
        this.dispatchEvent(new ShowToastEvent({
            title: action.toastTitle,
            message: action.toastMessage,
            variant: "success"
        }));
        this._activeAction = null;
    }

    handleModalCancel() {
        this.showModal = false;
        this._activeAction = null;
    }

    // ── Related Lists ────────────────────────────────────────────────────────

    get hasLocationData() {
        return this._locationData && this._locationData.data;
    }

    get assetColumns() {
        return [
            { label: "Asset", fieldName: "assetUrl", type: "url", typeAttributes: { label: { fieldName: "Name" }, target: "_self" } },
            { label: "Install Date", fieldName: "Antech_Install_Date__c", type: "date" },
            { label: "Status", fieldName: "Antech_Performance_Status__c", type: "text" },
            { label: "Uptime (hrs/day)", fieldName: "Antech_Avg_Uptime_Hours__c", type: "number", typeAttributes: { minimumFractionDigits: 1, maximumFractionDigits: 1 }, cellAttributes: { alignment: "right" } },
            { label: "Total Service Cost", fieldName: "Antech_Total_Service_Cost__c", type: "currency", cellAttributes: { alignment: "right" } }
        ];
    }

    get assetRows() {
        if (!this.hasLocationData) return [];
        return this._locationData.data.assets.map(a => ({
            ...a,
            assetUrl: `/lightning/r/Asset/${a.Id}/view`
        }));
    }

    get assetCount() {
        return this.assetRows.length;
    }

    get orderColumns() {
        return [
            { label: "Order Number", fieldName: "orderUrl", type: "url", typeAttributes: { label: { fieldName: "OrderNumber" }, target: "_self" } },
            { label: "Date", fieldName: "EffectiveDate", type: "date" },
            { label: "Status", fieldName: "Status", type: "text" },
            { label: "Total", fieldName: "TotalAmount", type: "currency", cellAttributes: { alignment: "right" } }
        ];
    }

    get orderRows() {
        if (!this.hasLocationData) return [];
        return this._locationData.data.orders.map(o => ({
            ...o,
            orderUrl: `/lightning/r/Order/${o.Id}/view`
        }));
    }

    get orderCount() {
        return this.orderRows.length;
    }

    get opportunityColumns() {
        return [
            { label: "Opportunity", fieldName: "oppUrl", type: "url", typeAttributes: { label: { fieldName: "Name" }, target: "_self" } },
            { label: "Stage", fieldName: "StageName", type: "text" },
            { label: "Amount", fieldName: "Amount", type: "currency", cellAttributes: { alignment: "right" } },
            { label: "Close Date", fieldName: "CloseDate", type: "date" }
        ];
    }

    get opportunityRows() {
        if (!this.hasLocationData) return [];
        return this._locationData.data.opportunities.map(o => ({
            ...o,
            oppUrl: `/lightning/r/Opportunity/${o.Id}/view`
        }));
    }

    get opportunityCount() {
        return this.opportunityRows.length;
    }

    get serviceCaseColumns() {
        return [
            { label: "Case", fieldName: "caseUrl", type: "url", typeAttributes: { label: { fieldName: "CaseNumber" }, target: "_self" } },
            { label: "Subject", fieldName: "Subject", type: "text" },
            { label: "Status", fieldName: "Status", type: "text" },
            { label: "Priority", fieldName: "Priority", type: "text" },
            { label: "Service Cost", fieldName: "Antech_Service_Cost__c", type: "currency", cellAttributes: { alignment: "right" } }
        ];
    }

    get serviceCaseRows() {
        if (!this.hasLocationData) return [];
        return this._locationData.data.serviceCases.map(c => ({
            ...c,
            caseUrl: `/lightning/r/Case/${c.Id}/view`
        }));
    }

    get serviceCaseCount() {
        return this.serviceCaseRows.length;
    }

    get returnCaseColumns() {
        return [
            { label: "Case", fieldName: "caseUrl", type: "url", typeAttributes: { label: { fieldName: "CaseNumber" }, target: "_self" } },
            { label: "Subject", fieldName: "Subject", type: "text" },
            { label: "Status", fieldName: "Status", type: "text" },
            { label: "Priority", fieldName: "Priority", type: "text" },
            { label: "Created", fieldName: "CreatedDate", type: "date" }
        ];
    }

    get returnCaseRows() {
        if (!this.hasLocationData) return [];
        return this._locationData.data.returnCases.map(c => ({
            ...c,
            caseUrl: `/lightning/r/Case/${c.Id}/view`
        }));
    }

    get returnCaseCount() {
        return this.returnCaseRows.length;
    }
}
