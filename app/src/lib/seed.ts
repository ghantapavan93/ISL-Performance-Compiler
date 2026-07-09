// ─────────────────────────────────────────────────────────────────────────────
// Seeded demo data — Cherchenko Demo Agency
// One polished story: Elizabeth (client) → Sarah (producer) → Natalie (team
// lead) → Vlad (owner view). All data is clearly seeded demo data.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  Agency, User, Client, AgencyPromise, Producer, Call, EvidenceSpan,
  ExecutionDebt, ExecutionSprint, VerificationWindow, OutcomeSnapshot,
  Playbook, ProcessingJob, AuditEvent, RolloutStep, FeatureFlag,
  BehaviorDefinition,
} from "./types";

export const agency: Agency = {
  id: "agy_cherchenko_demo",
  name: "Cherchenko Demo Agency",
  location: "Irving, TX",
  productLines: [
    "Auto", "Home", "Renters", "Condo", "Life", "Business",
    "Umbrella", "Flood", "Motorcycle", "Boat", "RV",
  ],
  states: ["TX"],
  plan: "PILOT",
};

export const users: User[] = [
  { id: "usr_vlad", agencyId: agency.id, name: "Vlad", role: "OWNER", title: "Agency Owner", initials: "VC", photo: "/img/people/vlad.jpg" },
  { id: "usr_natalie", agencyId: agency.id, name: "Natalie", role: "TEAM_LEAD", title: "Team Lead · Onboarding", initials: "NA", photo: "/img/people/natalie.jpg" },
  { id: "usr_sarah", agencyId: agency.id, name: "Sarah", role: "PRODUCER", title: "Personal Lines Producer", initials: "SA", photo: "/img/people/sarah.jpg" },
  { id: "usr_marcus", agencyId: agency.id, name: "Marcus", role: "PRODUCER", title: "Personal Lines Producer", initials: "MA", photo: "/img/people/marcus.jpg" },
  { id: "usr_elena", agencyId: agency.id, name: "Elena", role: "ONBOARDING", title: "Onboarding Specialist", initials: "EL", photo: "/img/people/elena.jpg" },
  { id: "usr_devon", agencyId: agency.id, name: "Devon", role: "SDR", title: "Sales Development Rep", initials: "DE" },
  { id: "usr_renata", agencyId: agency.id, name: "Renata", role: "SERVICE", title: "Customer Experience Manager", initials: "RE" },
];

// ── Producers ────────────────────────────────────────────────────────────────

export const producers: Producer[] = [
  {
    id: "prd_sarah", agencyId: agency.id, userId: "usr_sarah", name: "Sarah", initials: "SA", photo: "/img/people/sarah.jpg",
    tenureMonths: 14, callsThisWeek: 61, quotesThisWeek: 18, premiumMTD: 41200,
    closeRate: 17, expectedCloseRate: 26, activityPace: "ON_PACE",
    headline: "Strong activity, weak direct close after cost presentation",
  },
  {
    id: "prd_marcus", agencyId: agency.id, userId: "usr_marcus", name: "Marcus", initials: "MA", photo: "/img/people/marcus.jpg",
    tenureMonths: 22, callsThisWeek: 48, quotesThisWeek: 15, premiumMTD: 58400,
    closeRate: 24, expectedCloseRate: 26, activityPace: "ON_PACE",
    headline: "Solid closer, misses Home + Auto bundle pivots",
  },
  {
    id: "prd_elena", agencyId: agency.id, userId: "usr_elena", name: "Elena", initials: "EL", photo: "/img/people/elena.jpg",
    tenureMonths: 8, callsThisWeek: 33, quotesThisWeek: 0,
    closeRate: 0, expectedCloseRate: 0, activityPace: "AHEAD",
    headline: "Completes onboarding, skips the referral ask",
  },
];

// ── Client: Elizabeth ────────────────────────────────────────────────────────

export const clients: Client[] = [
  {
    id: "cli_elizabeth",
    agencyId: agency.id,
    name: "Elizabeth Warren-Hale",
    photo: "/img/people/elizabeth.jpg",
    stage: "PENDING_DECISION",
    productInterest: ["Home + Auto bundle", "Umbrella review (suggested)"],
    reasonForContact: "Shopping her Home + Auto after a rate increase with her current carrier.",
    preference: { channel: "TEXT", note: "Email or text preferred. Avoid long calls." },
    emotionalState: "Cooperative but fatigued — has repeated her situation to two other agencies already.",
    currentConcern: "Tired of repeated, long insurance calls. Wants a final number, not another discovery conversation.",
    documents: [
      { name: "Current auto declarations page.pdf", uploadedAt: "Yesterday, 2:14 PM" },
      { name: "Homeowners policy summary.pdf", uploadedAt: "Yesterday, 2:16 PM" },
      { name: "Driver license (photo).jpg", uploadedAt: "Yesterday, 2:19 PM" },
    ],
    openQuestions: [
      "Does the bundle discount apply if the auto policy starts two weeks before the home policy?",
      "What would an umbrella add per month on top of the bundle?",
    ],
    nextBestAction: "Confirm quote receipt by text and ask if she wants to move forward. Do not re-open discovery.",
    handoffWarning: "Do not restart discovery. Intake is complete, documents are uploaded, and the final bundle comparison was promised by 4:00 PM today.",
    continuityRisk: true,
    riskReason: "Promise due at 4:00 PM today + client explicitly fatigued by repeated calls. A cold handoff likely loses the bundle.",
    journey: [
      { id: "j1", label: "Inbound quote request", detail: "Web form — Home + Auto bundle interest", at: "Tue, 10:05 AM", state: "done" },
      { id: "j2", label: "Discovery call with Sarah", detail: "22 min · intake complete · CallJoyna summary attached", at: "Tue, 3:40 PM", state: "done" },
      { id: "j3", label: "Documents uploaded", detail: "3 documents via secure link", at: "Yesterday, 2:19 PM", state: "done" },
      { id: "j4", label: "Final bundle quote promised", detail: "Sarah committed to final Home + Auto comparison by 4:00 PM today", at: "Today, 11:20 AM", state: "current" },
      { id: "j5", label: "Decision + onboarding", detail: "If yes → Natalie schedules onboarding appointment", at: "Pending", state: "next" },
    ],
    lastSummary: {
      callId: "call_1042",
      at: "Today, 11:20 AM",
      producerName: "Sarah",
      summary:
        "Elizabeth confirmed she wants the final Home + Auto bundle comparison today. She repeated that she has already been through two long calls with other agencies and does not want to re-explain her situation. Sarah committed to sending the final bundle quote by 4:00 PM. Elizabeth asked whether an umbrella policy would make sense given the new home value — flagged as a review opportunity for a licensed agent. Preferred channel reconfirmed: text first, email for documents.",
      extractedBy: "AI",
      confidence: 0.93,
      approvedBy: "Natalie",
    },
  },
  {
    id: "cli_daniels",
    agencyId: agency.id,
    name: "Robert Daniels",
    photo: "/img/people/robert.jpg",
    stage: "ONBOARDING",
    productInterest: ["Auto", "Renters"],
    reasonForContact: "New lease requires renters coverage; bundling auto.",
    preference: { channel: "CALL", note: "Prefers a quick call after 5 PM." },
    emotionalState: "Positive, ready to move.",
    currentConcern: "Wants effective dates aligned to lease start.",
    documents: [{ name: "Lease agreement.pdf", uploadedAt: "Mon, 9:02 AM" }],
    openQuestions: ["Can the renters policy start on the 15th?"],
    nextBestAction: "Confirm onboarding appointment and set effective dates.",
    handoffWarning: "Onboarding scheduled — confirm, don't re-quote.",
    continuityRisk: false,
    journey: [
      { id: "j1", label: "Referral inbound", detail: "Referred by existing client", at: "Mon, 8:40 AM", state: "done" },
      { id: "j2", label: "Quote presented", detail: "Auto + Renters bundle accepted", at: "Wed, 4:15 PM", state: "done" },
      { id: "j3", label: "Onboarding appointment", detail: "Elena — tomorrow 5:30 PM", at: "Tomorrow", state: "current" },
    ],
    lastSummary: {
      callId: "call_1030", at: "Wed, 4:15 PM", producerName: "Marcus",
      summary: "Accepted Auto + Renters bundle. Wants effective dates aligned with lease. Onboarding set with Elena.",
      extractedBy: "AI", confidence: 0.9, approvedBy: "Natalie",
    },
  },
  {
    id: "cli_okafor",
    agencyId: agency.id,
    name: "Grace Okafor",
    photo: "/img/people/grace.jpg",
    stage: "ACTIVE",
    productInterest: ["Home", "Auto"],
    reasonForContact: "Rate increase at renewal — mentioned a competitor quote.",
    preference: { channel: "EMAIL", note: "Email summaries; works nights." },
    emotionalState: "Frustrated by the increase; loyal but price-sensitive.",
    currentConcern: "\"Another company quoted me lower\" — retention risk language detected.",
    documents: [],
    openQuestions: ["Can the deductible change offset the renewal increase?"],
    nextBestAction: "Retention save review by licensed agent — deductible + bundle re-rate options.",
    handoffWarning: "Retention playbook active — do not treat as a cold re-quote.",
    continuityRisk: true,
    riskReason: "Retention-risk language on last service call; renewal in 12 days.",
    journey: [
      { id: "j1", label: "Renewal notice", detail: "+18% premium at renewal", at: "Last week", state: "done" },
      { id: "j2", label: "Service call", detail: "Mentioned competitor quote — flagged", at: "Thu, 1:05 PM", state: "current" },
      { id: "j3", label: "Retention review", detail: "Assigned to Marcus", at: "Pending", state: "next" },
    ],
    lastSummary: {
      callId: "call_1036", at: "Thu, 1:05 PM", producerName: "Service line",
      summary: "Grace asked why her renewal went up 18% and said a competitor quoted lower. Retention-risk language detected; retention save review suggested for licensed agent.",
      extractedBy: "AI", confidence: 0.88,
    },
  },
];

// ── Promises ─────────────────────────────────────────────────────────────────

export const promises: AgencyPromise[] = [
  {
    id: "prm_4pm_quote",
    agencyId: agency.id,
    clientId: "cli_elizabeth",
    clientName: "Elizabeth Warren-Hale",
    ownerId: "usr_sarah",
    ownerName: "Sarah",
    text: "Send the final Home + Auto bundle quote comparison",
    dueAt: "Today, 4:00 PM",
    dueLabel: "Due today · 4:00 PM",
    status: "DUE_SOON",
    sourceCallId: "call_1042",
    sourceQuote: "“I’ll have that final bundle comparison over to you by 4 o’clock today, I promise.”",
    confidence: 0.96,
    patternNote: "Third vague-follow-up pattern flagged on Sarah's calls this week — this promise is specific; protect it.",
  },
  {
    id: "prm_deductible",
    agencyId: agency.id,
    clientId: "cli_okafor",
    clientName: "Grace Okafor",
    ownerId: "usr_marcus",
    ownerName: "Marcus",
    text: "Confirm deductible options that could offset the renewal increase",
    dueAt: "Yesterday, 5:00 PM",
    dueLabel: "Overdue · 19h",
    status: "OVERDUE",
    sourceCallId: "call_1036",
    sourceQuote: "“Let me check the deductible options and I’ll confirm by end of day tomorrow.”",
    confidence: 0.91,
    escalation: "Escalated to Natalie — renewal in 12 days, retention risk active.",
  },
  {
    id: "prm_onboarding",
    agencyId: agency.id,
    clientId: "cli_daniels",
    clientName: "Robert Daniels",
    ownerId: "usr_elena",
    ownerName: "Elena",
    text: "Send onboarding appointment confirmation with effective dates",
    dueAt: "Today, 12:00 PM",
    dueLabel: "Overdue · 1h",
    status: "OVERDUE",
    sourceCallId: "call_1030",
    sourceQuote: "“I’ll send you the confirmation with the exact effective dates by noon.”",
    confidence: 0.89,
  },
  {
    id: "prm_cancellation",
    agencyId: agency.id,
    clientId: "cli_okafor",
    clientName: "Grace Okafor",
    ownerId: "usr_marcus",
    ownerName: "Marcus",
    text: "Call back after she talks with her spouse about the re-rate",
    dueAt: "Tomorrow, 10:00 AM",
    dueLabel: "Due tomorrow · 10:00 AM",
    status: "OPEN",
    sourceCallId: "call_1036",
    sourceQuote: "“Talk it over tonight and I’ll call you tomorrow morning at 10.”",
    confidence: 0.87,
  },
  {
    id: "prm_fulfilled",
    agencyId: agency.id,
    clientId: "cli_daniels",
    clientName: "Robert Daniels",
    ownerId: "usr_marcus",
    ownerName: "Marcus",
    text: "Email the Auto + Renters bundle quote",
    dueAt: "Wed, 6:00 PM",
    dueLabel: "Fulfilled on time",
    status: "FULFILLED",
    sourceCallId: "call_1030",
    sourceQuote: "“You’ll have the bundle quote in your inbox before 6 tonight.”",
    confidence: 0.94,
    completionProof: "Sent 5:41 PM · quote email opened 6:03 PM",
    verifiedBy: "Natalie",
  },
];

// ── Behavior definitions ─────────────────────────────────────────────────────

export const behaviors: BehaviorDefinition[] = [
  {
    id: "beh_direct_close",
    key: "direct_close_after_cost",
    name: "Direct close after cost presentation",
    description: "After presenting cost, ask for the sale or define a specific next step with an owner and a deadline.",
    playbookId: "pb_direct_close",
  },
  {
    id: "beh_bundle_pivot",
    key: "bundle_pivot",
    name: "Home + Auto bundle pivot",
    description: "On mono-line quotes, pivot to the bundle comparison before presenting final cost.",
    playbookId: "pb_bundle_pivot",
  },
  {
    id: "beh_referral_ask",
    key: "referral_ask",
    name: "Referral ask at onboarding",
    description: "Every completed onboarding ends with a referral ask and a Google review ask.",
    playbookId: "pb_referral_ask",
  },
];

// ── Execution debt ───────────────────────────────────────────────────────────

export const executionDebts: ExecutionDebt[] = [
  {
    id: "debt_sarah_close",
    agencyId: agency.id,
    producerId: "prd_sarah",
    producerName: "Sarah",
    behaviorGap: "Weak direct close after cost presentation",
    pattern: "Price presentation does not transition into a direct close. Calls end with vague follow-up: “I’ll send that over and you can take a look.”",
    premiumAtRisk: 18800,
    premiumBasis: "72 quotes/mo × (26% expected − 17% actual close) ≈ 6.5 lost policies × ~$2,900 avg monthlyized premium",
    evidenceCount: 5,
    evidenceTotal: 7,
    recommendedSprintId: "spr_direct_close",
    recommendedSprint: "Direct Close Sprint",
    urgency: "HIGH",
    status: "DETECTED",
    detectedAt: "Today, 9:12 AM",
    evidenceSpanIds: ["ev_1", "ev_2", "ev_3", "ev_4", "ev_5"],
  },
  {
    id: "debt_marcus_bundle",
    agencyId: agency.id,
    producerId: "prd_marcus",
    producerName: "Marcus",
    behaviorGap: "Missed Home + Auto bundle pivots",
    pattern: "Auto-only quotes proceed to cost without offering the bundle comparison. 3 of 6 eligible calls this week.",
    premiumAtRisk: 9400,
    premiumBasis: "~6 bundle-eligible mono-line quotes/wk × missed multi-line uplift ≈ $9.4k/mo",
    evidenceCount: 3,
    evidenceTotal: 6,
    recommendedSprintId: "spr_bundle_pivot",
    recommendedSprint: "Bundle Pivot Sprint",
    urgency: "MEDIUM",
    status: "DETECTED",
    detectedAt: "Yesterday, 4:47 PM",
    evidenceSpanIds: [],
  },
  {
    id: "debt_elena_referral",
    agencyId: agency.id,
    producerId: "prd_elena",
    producerName: "Elena",
    behaviorGap: "No referral ask after onboarding",
    pattern: "Onboarding completes cleanly but ends without the referral ask or Google review ask. 4 of 5 onboardings this week.",
    premiumAtRisk: 5600,
    premiumBasis: "~20 onboards/mo × 0.4 referral/ask × ~$700 avg premium ≈ $5.6k/mo of un-sourced pipeline",
    evidenceCount: 4,
    evidenceTotal: 5,
    recommendedSprintId: "spr_referral_ask",
    recommendedSprint: "Referral Ask Sprint",
    urgency: "MEDIUM",
    status: "DETECTED",
    detectedAt: "Yesterday, 2:03 PM",
    evidenceSpanIds: [],
  },
];

// ── Evidence spans (Sarah, 5 of 7 comparable quote calls) ────────────────────

export const evidenceSpans: EvidenceSpan[] = [
  {
    id: "ev_1",
    callId: "call_1042",
    callLabel: "Quote presentation · Elizabeth W.",
    at: "Today, 11:20 AM",
    timestamp: "18:42",
    transcriptSnippet: "“So that’s where the bundle lands. I’ll send that over and you can take a look.”",
    expectedBehavior: "Ask for the sale, or set a specific next action with an owner and a deadline.",
    observedBehavior: "Cost presented, then a vague hand-off. No ask, no owner, no deadline.",
    missingElement: "Direct close · specific next step",
    confidence: 0.96,
    playbookVersion: "Direct Close After Cost Presentation v2.1",
    approvalState: "PENDING",
    reviewTier: "AUTO_ACCEPT",
  },
  {
    id: "ev_2",
    callId: "call_1038",
    callLabel: "Quote presentation · K. Mendez",
    at: "Yesterday, 3:05 PM",
    timestamp: "14:11",
    transcriptSnippet: "“Take a look when you get a chance and let me know what you think.”",
    expectedBehavior: "“Would you like to move forward today?” or a scheduled decision call.",
    observedBehavior: "Open-ended review request. Client controls the timeline.",
    missingElement: "Direct close · deadline",
    confidence: 0.91,
    playbookVersion: "Direct Close After Cost Presentation v2.1",
    approvalState: "PENDING",
    reviewTier: "STANDARD_REVIEW",
  },
  {
    id: "ev_3",
    callId: "call_1035",
    callLabel: "Quote presentation · T. Nguyen",
    at: "Wed, 10:48 AM",
    timestamp: "21:37",
    transcriptSnippet: "“No rush at all — whenever you’re ready, just give me a call back.”",
    expectedBehavior: "Transition from cost to payment ask, or book the decision call before hanging up.",
    observedBehavior: "Deferred entirely to the client. No next step scheduled.",
    missingElement: "Direct close · owner · deadline",
    confidence: 0.89,
    playbookVersion: "Direct Close After Cost Presentation v2.1",
    approvalState: "PENDING",
    reviewTier: "STANDARD_REVIEW",
  },
  {
    id: "ev_4",
    callId: "call_1031",
    callLabel: "Quote presentation · D. Osei",
    at: "Tue, 4:22 PM",
    timestamp: "16:05",
    transcriptSnippet: "“I’ll email everything tonight so you have it all in writing.”",
    expectedBehavior: "Ask for the sale after cost presentation; email is a supplement, not the close.",
    observedBehavior: "Substituted the ask with a document send.",
    missingElement: "Direct close",
    confidence: 0.78,
    playbookVersion: "Direct Close After Cost Presentation v2.1",
    approvalState: "PENDING",
    reviewTier: "ESCALATE",
  },
  {
    id: "ev_5",
    callId: "call_1027",
    callLabel: "Quote presentation · P. Whitfield",
    at: "Mon, 1:58 PM",
    timestamp: "19:29",
    transcriptSnippet: "“Let me know if you have any questions after you look it over.”",
    expectedBehavior: "“Are you comfortable getting this started?” then set the payment step.",
    observedBehavior: "Q&A offer instead of a close attempt.",
    missingElement: "Direct close · specific next step",
    confidence: 0.9,
    playbookVersion: "Direct Close After Cost Presentation v2.1",
    approvalState: "PENDING",
    reviewTier: "STANDARD_REVIEW",
  },
];

// ── Sprints ──────────────────────────────────────────────────────────────────

export const sprints: ExecutionSprint[] = [
  {
    id: "spr_direct_close",
    agencyId: agency.id,
    producerId: "prd_sarah",
    producerName: "Sarah",
    name: "Direct Close Sprint",
    issue: "Weak direct close after cost presentation — 5 of 7 comparable quote calls show a vague follow-up instead of an ask.",
    playbookId: "pb_direct_close",
    playbookVersion: "v2.1",
    trainingAssets: [
      { id: "ta_1", title: "Asking for the Sale", source: "ISL_MASTERCLASS", duration: "18 min" },
      { id: "ta_2", title: "Combining Cost Presentation and Asking for the Sale", source: "ISL_MASTERCLASS", duration: "22 min" },
      { id: "ta_3", title: "Lead Follow-Up Blueprint", source: "SOP_VAULT", duration: "SOP" },
    ],
    rolePlayPrompt: "Transition from cost presentation to payment ask. Partner plays a price-hesitant Home + Auto bundle shopper. Sarah must ask for the sale or set an owner + deadline next step — no “I’ll send it over.”",
    verificationWindowId: "vw_sarah_close",
    successThreshold: "4 of the next 5 comparable quote presentation calls show a direct close or a specific next step",
    status: "PENDING_APPROVAL",
    idempotencyKey: "evt_cj_9d41:direct_close:prd_sarah",
  },
];

// ── Verification window ──────────────────────────────────────────────────────

export const verificationWindows: VerificationWindow[] = [
  {
    id: "vw_sarah_close",
    sprintId: "spr_direct_close",
    producerName: "Sarah",
    behavior: "Direct close after cost presentation",
    requiredCallCount: 5,
    successThreshold: 4,
    status: "OPEN",
    calls: [
      {
        id: "vc_1", index: 1, callLabel: "Quote presentation · R. Alvarez", clientName: "R. Alvarez",
        at: "Today, 2:10 PM", comparable: true, behaviorPresent: true,
        evidenceSnippet: "“Would you like to move forward with the bundle today?”",
        promiseStatus: "No promise made", confidence: 0.95, state: "VERIFIED",
      },
      {
        id: "vc_2", index: 2, callLabel: "Quote presentation · J. Kim", clientName: "J. Kim",
        at: "Today, 3:35 PM", comparable: true, behaviorPresent: true,
        evidenceSnippet: "“Are you comfortable getting this started? I can take payment now or book us for 9 AM tomorrow.”",
        promiseStatus: "Decision call · tomorrow 9:00 AM", confidence: 0.93, state: "VERIFIED",
      },
      {
        id: "vc_3", index: 3, callLabel: "Follow-up · M. Brooks", clientName: "M. Brooks",
        at: "Tomorrow, 10:15 AM", comparable: false, behaviorPresent: null,
        evidenceSnippet: "Not a cost presentation — excluded from the window.",
        promiseStatus: "—", confidence: null, state: "INSUFFICIENT_EVIDENCE",
      },
      {
        id: "vc_4", index: 4, callLabel: "Quote presentation · A. Fontaine", clientName: "A. Fontaine",
        at: "Tomorrow, 1:40 PM", comparable: true, behaviorPresent: true,
        evidenceSnippet: "“Let’s lock this in — I’ll send the e-sign link while we’re on the phone.”",
        promiseStatus: "E-sign link sent live", confidence: 0.9,
        managerCorrection: "Natalie: upgraded from Promising Signal — close attempt was explicit.",
        state: "VERIFIED",
      },
      {
        id: "vc_5", index: 5, callLabel: "Quote presentation · L. Serrano", clientName: "L. Serrano",
        at: "Wed, 11:05 AM", comparable: true, behaviorPresent: false,
        evidenceSnippet: "“I’ll send it over tonight — take a look and we’ll go from there.”",
        promiseStatus: "Vague follow-up detected", confidence: 0.88, state: "NOT_IMPROVED",
      },
      {
        id: "vc_6", index: 6, callLabel: "Quote presentation · scheduled", clientName: "Next comparable call",
        at: "Wed, 3:30 PM", comparable: true, behaviorPresent: null,
        evidenceSnippet: "Awaiting call — window extends until 5 comparable calls are evaluated.",
        promiseStatus: "—", confidence: null, state: "AWAITING_CALL",
      },
    ],
  },
];

// ── Outcome snapshot ─────────────────────────────────────────────────────────

export const outcomes: OutcomeSnapshot[] = [
  {
    id: "out_sarah",
    sprintId: "spr_direct_close",
    producerName: "Sarah",
    periodBefore: "2 weeks before sprint",
    periodAfter: "2 weeks after sprint",
    metrics: [
      { label: "Direct close attempted", before: 29, after: 80, unit: "%" },
      { label: "Specific next step set", before: 43, after: 80, unit: "%" },
      { label: "Promise fulfilled on time", before: 50, after: 90, unit: "%" },
      { label: "Bundle discussion rate", before: 35, after: 70, unit: "%" },
      { label: "Onboarding appointment set", before: 45, after: 85, unit: "%" },
      { label: "Close rate", before: 17, after: 27, unit: "%" },
    ],
    weekly: [
      { week: "W-2", directClose: 27, nextStep: 41, closeRate: 16 },
      { week: "W-1", directClose: 31, nextStep: 45, closeRate: 18 },
      { week: "Sprint", directClose: 55, nextStep: 62, closeRate: 21 },
      { week: "W+1", directClose: 74, nextStep: 76, closeRate: 25 },
      { week: "W+2", directClose: 80, nextStep: 80, closeRate: 27 },
    ],
    caveat: "Seeded demo data. Associated movement, not automatic causation.",
  },
];

// ── Playbooks ────────────────────────────────────────────────────────────────

export const playbooks: Playbook[] = [
  {
    id: "pb_direct_close",
    key: "direct_close_after_cost",
    name: "Direct Close After Cost Presentation",
    role: "Personal Lines Producer",
    callType: "Quote presentation",
    products: ["Auto", "Home", "Renters", "Bundle"],
    expectedBehavior: "After the cost presentation, ask for the sale or define a specific next step with an owner and a deadline.",
    failureExamples: ["“I’ll send it over.”", "“Take a look.”", "“Let me know.”"],
    successExamples: ["“Would you like to move forward today?”", "“Are you comfortable getting this started?”"],
    verificationRule: "4 of the next 5 comparable calls",
    relatedTraining: ["Asking for the Sale", "Combining Cost Presentation and Asking for the Sale"],
    managerApprovalRequired: true,
    currentVersion: "v2.1",
    deployedAgencies: 12,
    category: "Sales",
    versions: [
      { version: "v2.1", publishedAt: "3 weeks ago", author: "ISL Playbook Team", status: "PUBLISHED", changelog: "Added “owner + deadline” requirement for next steps; expanded failure phrase library from real coaching calls." },
      { version: "v2.0", publishedAt: "2 months ago", author: "ISL Playbook Team", status: "DEPRECATED", changelog: "Merged with One Call Close step 6; verification window standardized to 5 comparable calls." },
      { version: "v1.0", publishedAt: "6 months ago", author: "Vlad", status: "DEPRECATED", changelog: "Initial behavior definition from the Asking for the Sale masterclass." },
    ],
  },
  {
    id: "pb_bundle_pivot",
    key: "bundle_pivot",
    name: "Home + Auto Bundle Pivot",
    role: "Personal Lines Producer",
    callType: "Quote presentation",
    products: ["Auto", "Home", "Bundle"],
    expectedBehavior: "On mono-line quotes, present the bundle comparison before final cost so the client sees the combined value.",
    failureExamples: ["Auto-only cost presented with no bundle mention."],
    successExamples: ["“Before I give you the final number — do you own or rent? Let me show you both ways.”"],
    verificationRule: "3 of the next 5 eligible mono-line calls",
    relatedTraining: ["One Call Close Masterclass · Multi-Lining (Vlad Cherchenko)"],
    managerApprovalRequired: true,
    currentVersion: "v1.3",
    deployedAgencies: 9,
    category: "Sales",
    versions: [
      { version: "v1.3", publishedAt: "1 month ago", author: "ISL Playbook Team", status: "PUBLISHED", changelog: "Eligibility rules exclude carrier-restricted states." },
      { version: "v1.0", publishedAt: "5 months ago", author: "Vlad", status: "DEPRECATED", changelog: "Initial definition." },
    ],
  },
  {
    id: "pb_referral_ask",
    key: "referral_ask",
    name: "Referral + Review Ask at Onboarding",
    role: "Onboarding Specialist",
    callType: "Onboarding",
    products: ["All lines"],
    expectedBehavior: "Every completed onboarding ends with the referral ask and the Google review ask, framed as helping people they care about.",
    failureExamples: ["Onboarding ends with “you’re all set!” and no ask."],
    successExamples: ["“Who do you know that’s complained about their rate this year? I’d love to help them the same way.”"],
    verificationRule: "4 of the next 5 completed onboardings",
    relatedTraining: ["The Ultimate Insurance Referral Program", "Service Training · Google Reviews"],
    managerApprovalRequired: false,
    currentVersion: "v1.1",
    deployedAgencies: 15,
    category: "Service",
    versions: [
      { version: "v1.1", publishedAt: "2 months ago", author: "ISL Playbook Team", status: "PUBLISHED", changelog: "Added review-ask timing guidance (after effective-date confirmation)." },
      { version: "v1.0", publishedAt: "7 months ago", author: "Vlad", status: "DEPRECATED", changelog: "Initial definition." },
    ],
  },
  {
    id: "pb_retention_save",
    key: "retention_save",
    name: "Rate Increase Retention Save",
    role: "Service",
    callType: "Service",
    products: ["Auto", "Home", "Bundle"],
    expectedBehavior: "On rate-increase language, acknowledge, re-shop deductible/bundle options, and set a specific save call before ending the conversation.",
    failureExamples: ["“Rates went up everywhere this year” with no next step."],
    successExamples: ["“Let me re-run this with two deductible options and call you Thursday at 10 — does that work?”"],
    verificationRule: "Save attempt logged on 100% of rate-increase calls",
    relatedTraining: ["Service Training · Rate Increases", "Service Training · Cancellation Requests"],
    managerApprovalRequired: false,
    currentVersion: "v1.0",
    deployedAgencies: 7,
    category: "Retention",
    versions: [
      { version: "v1.0", publishedAt: "3 months ago", author: "ISL Playbook Team", status: "PUBLISHED", changelog: "Initial definition from service training." },
    ],
  },
];

// ── Processing jobs (Ops) ────────────────────────────────────────────────────

export const processingJobs: ProcessingJob[] = [
  {
    id: "job_9d41",
    agencyId: agency.id,
    eventType: "calljoyna.call.analyzed",
    eventId: "evt_cj_9d41",
    idempotencyKey: "evt_cj_9d41:direct_close:prd_sarah",
    status: "FAILED",
    attempts: 2,
    lastError: "Upstream timeout after 30s while fetching transcript spans (ETIMEDOUT). Sender retried — duplicate delivery of evt_cj_9d41 detected in queue.",
    receivedAt: "Today, 9:11 AM",
    timeline: [
      { at: "9:11:02 AM", label: "Event received — calljoyna.call.analyzed (evt_cj_9d41)", kind: "info" },
      { at: "9:11:32 AM", label: "Worker attempt #1 failed — upstream timeout fetching transcript spans", kind: "error" },
      { at: "9:12:04 AM", label: "Retry queued with exponential backoff", kind: "warn" },
      { at: "9:12:41 AM", label: "Worker attempt #2 failed — upstream timeout persists", kind: "error" },
      { at: "9:12:45 AM", label: "Duplicate delivery of evt_cj_9d41 detected (sender-side retry after timeout)", kind: "warn" },
      { at: "9:12:45 AM", label: "Idempotency key matched — duplicate parked, no second sprint recommendation created", kind: "success" },
      { at: "9:12:46 AM", label: "Job moved to FAILED — manual replay available", kind: "warn" },
    ],
  },
  {
    id: "job_9d3e",
    agencyId: agency.id,
    eventType: "calljoyna.call.analyzed",
    eventId: "evt_cj_9d3e",
    idempotencyKey: "evt_cj_9d3e:capsule:cli_elizabeth",
    status: "SUCCEEDED",
    attempts: 1,
    receivedAt: "Today, 11:21 AM",
    timeline: [
      { at: "11:21:09 AM", label: "Event received — calljoyna.call.analyzed (evt_cj_9d3e)", kind: "info" },
      { at: "11:21:14 AM", label: "Continuity Capsule updated for Elizabeth W. · promise extracted (confidence 0.96)", kind: "success" },
      { at: "11:21:15 AM", label: "Human approval requested for capsule summary", kind: "info" },
    ],
  },
  {
    id: "job_9d2b",
    agencyId: agency.id,
    eventType: "calljoyna.call.analyzed",
    eventId: "evt_cj_9d2b",
    idempotencyKey: "evt_cj_9d2b:retention:cli_okafor",
    status: "SUCCEEDED",
    attempts: 1,
    receivedAt: "Thu, 1:06 PM",
    timeline: [
      { at: "1:06:11 PM", label: "Event received — calljoyna.call.analyzed (evt_cj_9d2b)", kind: "info" },
      { at: "1:06:15 PM", label: "Retention-risk language detected on Grace O. service call (confidence 0.88)", kind: "warn" },
      { at: "1:06:16 PM", label: "Retention review suggested for licensed agent — no client contact sent", kind: "success" },
    ],
  },
];

// ── Seed audit trail ─────────────────────────────────────────────────────────

export const seedAuditEvents: AuditEvent[] = [
  {
    id: "aud_1", agencyId: agency.id, at: "Today, 9:12 AM", actor: "Compiler AI", actorType: "AI",
    action: "EXECUTION_DEBT_DETECTED",
    target: "Sarah · direct_close_after_cost",
    detail: "Pattern found in 5 of 7 comparable quote calls (playbook v2.1). Recommended: Direct Close Sprint. Awaiting human review.",
  },
  {
    id: "aud_2", agencyId: agency.id, at: "Today, 9:12 AM", actor: "System", actorType: "SYSTEM",
    action: "IDEMPOTENCY_DUPLICATE_PARKED",
    target: "evt_cj_9d41",
    detail: "Duplicate delivery after sender timeout. Key evt_cj_9d41:direct_close:prd_sarah matched — no second sprint recommendation created.",
  },
  {
    id: "aud_3", agencyId: agency.id, at: "Today, 11:21 AM", actor: "Compiler AI", actorType: "AI",
    action: "PROMISE_EXTRACTED",
    target: "Elizabeth W. · final bundle quote by 4:00 PM",
    detail: "Extracted from call_1042 at 18:42 with confidence 0.96. Source quote preserved.",
  },
  {
    id: "aud_4", agencyId: agency.id, at: "Today, 11:24 AM", actor: "Natalie", actorType: "HUMAN",
    action: "CAPSULE_SUMMARY_APPROVED",
    target: "Elizabeth W. · Continuity Capsule",
    detail: "AI summary approved without edits. Handoff warning confirmed: do not restart discovery.",
  },
  {
    id: "aud_5", agencyId: agency.id, at: "Thu, 1:06 PM", actor: "Compiler AI", actorType: "AI",
    action: "RETENTION_RISK_FLAGGED",
    target: "Grace O.",
    detail: "“Another company quoted me lower” detected (confidence 0.88). Suggested review opportunity for licensed agent. No client contact sent automatically.",
  },
];

// ── Rollout ──────────────────────────────────────────────────────────────────

export const rolloutSteps: RolloutStep[] = [
  { id: "r1", label: "Agency profile", detail: "Cherchenko Demo Agency · Irving, TX · Farmers", state: "complete" },
  { id: "r2", label: "Products + states", detail: "11 product lines enabled · TX", state: "complete" },
  { id: "r3", label: "Team + roles", detail: "1 owner · 1 team lead · 2 producers · 1 onboarding", state: "complete" },
  { id: "r4", label: "Playbook package", detail: "ISL Core Sales Pack v2 · 4 playbooks activated", state: "complete" },
  { id: "r5", label: "Integrations", detail: "CallJoyna events connected · CRM placeholder · phone system placeholder", state: "active" },
  { id: "r6", label: "Pilot users", detail: "Sarah + Natalie in pilot · 2-week verification cycle", state: "active" },
  { id: "r7", label: "Full-team rollout", detail: "Unlocks after pilot success thresholds are met", state: "pending" },
];

export const featureFlags: FeatureFlag[] = [
  { key: "continuity_capsule", label: "Client Continuity Capsule", enabled: true, scope: "All roles" },
  { key: "promise_ledger", label: "Promise Ledger", enabled: true, scope: "All roles" },
  { key: "execution_debt", label: "Execution Debt Radar", enabled: true, scope: "Owner + Team Lead" },
  { key: "verification_window", label: "Verification Window", enabled: true, scope: "Owner + Team Lead" },
  { key: "product_opportunity_radar", label: "Product Opportunity Radar", enabled: false, scope: "Future vision" },
  { key: "retention_risk_radar", label: "Retention Risk Radar", enabled: true, scope: "Pilot" },
  { key: "cross_agency_benchmarking", label: "Cross-Agency Benchmarking", enabled: false, scope: "Future vision" },
  { key: "playbook_marketplace", label: "Playbook Marketplace", enabled: false, scope: "Future vision" },
];

// ── Integration health ───────────────────────────────────────────────────────

export const integrations = [
  { name: "CallJoyna events", status: "HEALTHY", note: "Webhook ingestion · last event 4 min ago", latency: "182 ms p95" },
  { name: "Daily Stat Tracker", status: "HEALTHY", note: "Outcome metrics sync · hourly", latency: "240 ms p95" },
  { name: "SOP Video Vault", status: "HEALTHY", note: "Training asset links resolved", latency: "95 ms p95" },
  { name: "CRM (placeholder)", status: "NOT_CONNECTED", note: "Adapter interface defined — connect per agency", latency: "—" },
  { name: "Phone system (placeholder)", status: "NOT_CONNECTED", note: "Adapter interface defined — connect per agency", latency: "—" },
] as const;
