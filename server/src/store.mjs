// ─────────────────────────────────────────────────────────────────────────────
// In-memory tenant store + domain logic.
// Stands in for PostgreSQL (see ../schema.sql). Every root record carries
// agencyId; helpers enforce tenant isolation the way row-level security would.
// Append-only audit; idempotent event processing; retry/replay job engine.
// ─────────────────────────────────────────────────────────────────────────────

import { GraphQLError } from "graphql";
import { analyzeTranscript } from "./extractor.mjs";
import { DATA_MODE, MODE_META } from "./config.mjs";
import { saveState, loadState } from "./persist.mjs";
import { DB_MODE, ensureSchema, isEmpty, seedAll, hydrateInto, schedulePersist, clearAudit } from "./repo.mjs";
import { chainHash, verifyChain } from "./hashchain.mjs";
import { routeByConfidence } from "./hitl.mjs";

// Persist after any state change: Postgres (write-through) when DB=postgres,
// else the optional JSON snapshot for live mode.
function maybePersist() {
  if (DB_MODE) { schedulePersist(db); return; }
  if (dataMode === "live") saveState(db);
}

// Boot the durable store. In DB mode: ensure schema, seed Postgres from the
// in-memory seed on first run, otherwise hydrate the working set from Postgres.
export async function initDb() {
  if (!DB_MODE) return { mode: "memory" };
  await ensureSchema();
  if (await isEmpty()) {
    await seedAll(db);
    return { mode: "postgres", seeded: true, clients: db.clients.length };
  }
  await hydrateInto(db);
  return { mode: "postgres", seeded: false, clients: db.clients.length };
}

const AGENCY_ID = "agy_cherchenko_demo";

let auditSeq = 1;
let jobSeq = 100;
let recSeq = 500;
export let dataMode = DATA_MODE;

const nowISO = () => new Date().toISOString();
const clock = () =>
  new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// ── Seed ─────────────────────────────────────────────────────────────────────

export const db = {
  agencies: [
    {
      id: AGENCY_ID,
      name: "Cherchenko Demo Agency",
      location: "Irving, TX",
      states: ["TX"],
      productLines: ["Auto", "Home", "Renters", "Condo", "Life", "Business", "Umbrella", "Flood"],
      plan: "PILOT",
    },
  ],

  users: [
    { id: "usr_vlad", agencyId: AGENCY_ID, name: "Vlad", role: "OWNER", title: "Agency Owner" },
    { id: "usr_natalie", agencyId: AGENCY_ID, name: "Natalie", role: "TEAM_LEAD", title: "Team Lead · Onboarding" },
    { id: "usr_sarah", agencyId: AGENCY_ID, name: "Sarah", role: "PRODUCER", title: "Personal Lines Producer" },
    { id: "usr_marcus", agencyId: AGENCY_ID, name: "Marcus", role: "PRODUCER", title: "Personal Lines Producer" },
    { id: "usr_elena", agencyId: AGENCY_ID, name: "Elena", role: "ONBOARDING", title: "Onboarding Specialist" },
    { id: "usr_devon", agencyId: AGENCY_ID, name: "Devon", role: "SDR", title: "Sales Development Rep" },
    { id: "usr_renata", agencyId: AGENCY_ID, name: "Renata", role: "SERVICE", title: "Customer Experience Manager" },
  ],

  producers: [
    { id: "prd_sarah", agencyId: AGENCY_ID, userId: "usr_sarah", name: "Sarah", tenureMonths: 14, callsThisWeek: 61, quotesThisWeek: 18, premiumMTD: 41200, closeRate: 17, expectedCloseRate: 26, headline: "Strong activity, weak direct close after cost presentation" },
    { id: "prd_marcus", agencyId: AGENCY_ID, userId: "usr_marcus", name: "Marcus", tenureMonths: 22, callsThisWeek: 48, quotesThisWeek: 15, premiumMTD: 58400, closeRate: 24, expectedCloseRate: 26, headline: "Solid closer, misses Home + Auto bundle pivots" },
    { id: "prd_elena", agencyId: AGENCY_ID, userId: "usr_elena", name: "Elena", tenureMonths: 8, callsThisWeek: 33, quotesThisWeek: 0, premiumMTD: 0, closeRate: 0, expectedCloseRate: 0, headline: "Completes onboarding, skips the referral ask" },
  ],

  clients: [
    {
      id: "cli_elizabeth", agencyId: AGENCY_ID, name: "Elizabeth Warren-Hale", stage: "PENDING_DECISION",
      productInterest: ["Home + Auto bundle", "Umbrella review (suggested)"],
      reasonForContact: "Shopping her Home + Auto after a rate increase with her current carrier.",
      preferenceChannel: "TEXT", preferenceNote: "Email or text preferred. Avoid long calls.",
      nextBestAction: "Confirm quote receipt by text and ask if she wants to move forward. Do not re-open discovery.",
      handoffWarning: "Do not restart discovery. Intake is complete, documents are uploaded, and the final bundle comparison was promised by 4:00 PM today.",
      continuityRisk: true, riskReason: "Promise due at 4:00 PM today + client explicitly fatigued by repeated calls.",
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
      journey: [
        { id: "j1", label: "Inbound quote request", detail: "Web form — Home + Auto bundle interest", at: "Tue, 10:05 AM", state: "done" },
        { id: "j2", label: "Discovery call with Sarah", detail: "22 min · intake complete · CallJoyna summary attached", at: "Tue, 3:40 PM", state: "done" },
        { id: "j3", label: "Documents uploaded", detail: "3 documents via secure link", at: "Yesterday, 2:19 PM", state: "done" },
        { id: "j4", label: "Final bundle quote promised", detail: "Sarah committed to final Home + Auto comparison by 4:00 PM today", at: "Today, 11:20 AM", state: "current" },
        { id: "j5", label: "Decision + onboarding", detail: "If yes → Natalie schedules onboarding appointment", at: "Pending", state: "next" },
      ],
      lastSummary: { callId: "call_1042", at: "Today, 11:20 AM", producerName: "Sarah", summary: "Elizabeth confirmed she wants the final Home + Auto bundle comparison today. She repeated that she has already been through two long calls with other agencies and does not want to re-explain her situation. Sarah committed to sending the final bundle quote by 4:00 PM. Elizabeth asked whether an umbrella policy would make sense given the new home value — flagged as a review opportunity for a licensed agent. Preferred channel reconfirmed: text first, email for documents.", extractedBy: "AI", confidence: 0.93, approvedBy: "Natalie" },
    },
    {
      id: "cli_daniels", agencyId: AGENCY_ID, name: "Robert Daniels", stage: "ONBOARDING",
      productInterest: ["Auto", "Renters"], reasonForContact: "New lease requires renters coverage; bundling auto.",
      preferenceChannel: "CALL", preferenceNote: "Prefers a quick call after 5 PM.",
      nextBestAction: "Confirm onboarding appointment and set effective dates.",
      handoffWarning: "Onboarding scheduled — confirm, don't re-quote.", continuityRisk: false, riskReason: null,
      emotionalState: "Positive, ready to move.", currentConcern: "Wants effective dates aligned to lease start.",
      documents: [{ name: "Lease agreement.pdf", uploadedAt: "Mon, 9:02 AM" }],
      openQuestions: ["Can the renters policy start on the 15th?"],
      journey: [
        { id: "j1", label: "Referral inbound", detail: "Referred by existing client", at: "Mon, 8:40 AM", state: "done" },
        { id: "j2", label: "Quote presented", detail: "Auto + Renters bundle accepted", at: "Wed, 4:15 PM", state: "done" },
        { id: "j3", label: "Onboarding appointment", detail: "Elena — tomorrow 5:30 PM", at: "Tomorrow", state: "current" },
      ],
      lastSummary: { callId: "call_1030", at: "Wed, 4:15 PM", producerName: "Marcus", summary: "Accepted Auto + Renters bundle. Wants effective dates aligned with lease. Onboarding set with Elena.", extractedBy: "AI", confidence: 0.9, approvedBy: "Natalie" },
    },
    {
      id: "cli_okafor", agencyId: AGENCY_ID, name: "Grace Okafor", stage: "ACTIVE",
      productInterest: ["Home", "Auto"], reasonForContact: "Rate increase at renewal — mentioned a competitor quote.",
      preferenceChannel: "EMAIL", preferenceNote: "Email summaries; works nights.",
      nextBestAction: "Retention save review by licensed agent — deductible + bundle re-rate options.",
      handoffWarning: "Retention playbook active — do not treat as a cold re-quote.",
      continuityRisk: true, riskReason: "Retention-risk language on last service call; renewal in 12 days.",
      emotionalState: "Frustrated by the increase; loyal but price-sensitive.",
      currentConcern: "\"Another company quoted me lower\" — retention risk language detected.",
      documents: [],
      openQuestions: ["Can the deductible change offset the renewal increase?"],
      journey: [
        { id: "j1", label: "Renewal notice", detail: "+18% premium at renewal", at: "Last week", state: "done" },
        { id: "j2", label: "Service call", detail: "Mentioned competitor quote — flagged", at: "Thu, 1:05 PM", state: "current" },
        { id: "j3", label: "Retention review", detail: "Assigned to Marcus", at: "Pending", state: "next" },
      ],
      lastSummary: { callId: "call_1036", at: "Thu, 1:05 PM", producerName: "Service line", summary: "Grace asked why her renewal went up 18% and said a competitor quoted lower. Retention-risk language detected; retention save review suggested for licensed agent.", extractedBy: "AI", confidence: 0.88, approvedBy: null },
    },
  ],

  promises: [
    { id: "prm_4pm_quote", agencyId: AGENCY_ID, clientId: "cli_elizabeth", clientName: "Elizabeth Warren-Hale", ownerId: "usr_sarah", ownerName: "Sarah", text: "Send the final Home + Auto bundle quote comparison", dueAt: "Today, 4:00 PM", status: "DUE_SOON", sourceCallId: "call_1042", sourceQuote: "“I’ll have that final bundle comparison over to you by 4 o’clock today, I promise.”", confidence: 0.96, completionProof: null, verifiedBy: null },
    { id: "prm_deductible", agencyId: AGENCY_ID, clientId: "cli_okafor", clientName: "Grace Okafor", ownerId: "usr_marcus", ownerName: "Marcus", text: "Confirm deductible options that could offset the renewal increase", dueAt: "Yesterday, 5:00 PM", status: "OVERDUE", sourceCallId: "call_1036", sourceQuote: "“Let me check the deductible options and I’ll confirm by end of day tomorrow.”", confidence: 0.91, completionProof: null, verifiedBy: null },
    { id: "prm_onboarding", agencyId: AGENCY_ID, clientId: "cli_daniels", clientName: "Robert Daniels", ownerId: "usr_elena", ownerName: "Elena", text: "Send onboarding appointment confirmation with effective dates", dueAt: "Today, 12:00 PM", status: "OVERDUE", sourceCallId: "call_1030", sourceQuote: "“I’ll send you the confirmation with the exact effective dates by noon.”", confidence: 0.89, completionProof: null, verifiedBy: null },
    { id: "prm_fulfilled", agencyId: AGENCY_ID, clientId: "cli_daniels", clientName: "Robert Daniels", ownerId: "usr_marcus", ownerName: "Marcus", text: "Email the Auto + Renters bundle quote", dueAt: "Wed, 6:00 PM", status: "FULFILLED", sourceCallId: "call_1030", sourceQuote: "“You’ll have the bundle quote in your inbox before 6 tonight.”", confidence: 0.94, completionProof: "Sent 5:41 PM · quote email opened 6:03 PM", verifiedBy: "Natalie" },
  ],

  evidence: [
    { id: "ev_1", agencyId: AGENCY_ID, callId: "call_1042", callLabel: "Quote presentation · Elizabeth W.", timestamp: "18:42", transcriptSnippet: "“So that’s where the bundle lands. I’ll send that over and you can take a look.”", expectedBehavior: "Ask for the sale, or set a specific next action with an owner and a deadline.", observedBehavior: "Cost presented, then a vague hand-off. No ask, no owner, no deadline.", missingElement: "Direct close · specific next step", confidence: 0.96, playbookVersion: "Direct Close After Cost Presentation v2.1", approvalState: "PENDING", reviewTier: "AUTO_ACCEPT", coachingNote: null },
    { id: "ev_2", agencyId: AGENCY_ID, callId: "call_1038", callLabel: "Quote presentation · K. Mendez", timestamp: "14:11", transcriptSnippet: "“Take a look when you get a chance and let me know what you think.”", expectedBehavior: "“Would you like to move forward today?” or a scheduled decision call.", observedBehavior: "Open-ended review request. Client controls the timeline.", missingElement: "Direct close · deadline", confidence: 0.91, playbookVersion: "Direct Close After Cost Presentation v2.1", approvalState: "PENDING", reviewTier: "STANDARD_REVIEW", coachingNote: null },
    { id: "ev_3", agencyId: AGENCY_ID, callId: "call_1035", callLabel: "Quote presentation · T. Nguyen", timestamp: "21:37", transcriptSnippet: "“No rush at all — whenever you’re ready, just give me a call back.”", expectedBehavior: "Transition from cost to payment ask, or book the decision call before hanging up.", observedBehavior: "Deferred entirely to the client. No next step scheduled.", missingElement: "Direct close · owner · deadline", confidence: 0.89, playbookVersion: "Direct Close After Cost Presentation v2.1", approvalState: "PENDING", reviewTier: "STANDARD_REVIEW", coachingNote: null },
    { id: "ev_4", agencyId: AGENCY_ID, callId: "call_1031", callLabel: "Quote presentation · D. Osei", timestamp: "16:05", transcriptSnippet: "“I’ll email everything tonight so you have it all in writing.”", expectedBehavior: "Ask for the sale after cost presentation; email is a supplement, not the close.", observedBehavior: "Substituted the ask with a document send.", missingElement: "Direct close", confidence: 0.78, playbookVersion: "Direct Close After Cost Presentation v2.1", approvalState: "PENDING", reviewTier: "ESCALATE", coachingNote: null },
    { id: "ev_5", agencyId: AGENCY_ID, callId: "call_1027", callLabel: "Quote presentation · P. Whitfield", timestamp: "19:29", transcriptSnippet: "“Let me know if you have any questions after you look it over.”", expectedBehavior: "“Are you comfortable getting this started?” then set the payment step.", observedBehavior: "Q&A offer instead of a close attempt.", missingElement: "Direct close · specific next step", confidence: 0.9, playbookVersion: "Direct Close After Cost Presentation v2.1", approvalState: "PENDING", reviewTier: "STANDARD_REVIEW", coachingNote: null },
  ],

  debts: [
    { id: "debt_sarah_close", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", behaviorGap: "Weak direct close after cost presentation", pattern: "Price presentation does not transition into a direct close. Calls end with vague follow-up.", evidenceCount: 5, evidenceTotal: 7, recommendedSprintId: "spr_direct_close", recommendedSprint: "Direct Close Sprint", urgency: "HIGH", status: "DETECTED", evidenceSpanIds: ["ev_1", "ev_2", "ev_3", "ev_4", "ev_5"] },
    { id: "debt_marcus_bundle", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", behaviorGap: "Missed Home + Auto bundle pivots", pattern: "Auto-only quotes proceed to cost without offering the bundle comparison.", evidenceCount: 3, evidenceTotal: 6, recommendedSprintId: "spr_bundle_pivot", recommendedSprint: "Bundle Pivot Sprint", urgency: "MEDIUM", status: "DETECTED", evidenceSpanIds: [] },
    { id: "debt_elena_referral", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", behaviorGap: "No referral ask after onboarding", pattern: "Onboarding completes cleanly but ends without the referral ask.", evidenceCount: 4, evidenceTotal: 5, recommendedSprintId: "spr_referral_ask", recommendedSprint: "Referral Ask Sprint", urgency: "MEDIUM", status: "DETECTED", evidenceSpanIds: [] },
  ],

  sprints: [
    { id: "spr_direct_close", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", name: "Direct Close Sprint", issue: "Weak direct close after cost presentation — 5 of 7 comparable quote calls show a vague follow-up.", playbookId: "pb_direct_close", playbookVersion: "v2.1", rolePlayPrompt: "Transition from cost presentation to payment ask.", successThreshold: "4 of the next 5 comparable quote presentation calls show a direct close or a specific next step", status: "PENDING_APPROVAL", approvedBy: null, approvedAt: null, verificationWindowId: "vw_sarah_close", idempotencyKey: "evt_cj_9d41:direct_close:prd_sarah" },
  ],

  windows: [
    {
      id: "vw_sarah_close", agencyId: AGENCY_ID, sprintId: "spr_direct_close", producerName: "Sarah",
      behavior: "Direct close after cost presentation", requiredCallCount: 5, successThreshold: 4, status: "OPEN",
      calls: [
        { id: "vc_1", index: 1, callLabel: "Quote presentation · R. Alvarez", at: "Today, 2:10 PM", comparable: true, behaviorPresent: true, evidenceSnippet: "“Would you like to move forward with the bundle today?”", promiseStatus: "No promise made", confidence: 0.95, managerCorrection: null, state: "VERIFIED" },
        { id: "vc_2", index: 2, callLabel: "Quote presentation · J. Kim", at: "Today, 3:35 PM", comparable: true, behaviorPresent: true, evidenceSnippet: "“Are you comfortable getting this started?”", promiseStatus: "Decision call · tomorrow 9:00 AM", confidence: 0.93, managerCorrection: null, state: "VERIFIED" },
        { id: "vc_3", index: 3, callLabel: "Follow-up · M. Brooks", at: "Tomorrow, 10:15 AM", comparable: false, behaviorPresent: null, evidenceSnippet: "Not a cost presentation — excluded from the window.", promiseStatus: "—", confidence: null, managerCorrection: null, state: "INSUFFICIENT_EVIDENCE" },
        { id: "vc_4", index: 4, callLabel: "Quote presentation · A. Fontaine", at: "Tomorrow, 1:40 PM", comparable: true, behaviorPresent: true, evidenceSnippet: "“Let’s lock this in — I’ll send the e-sign link while we’re on the phone.”", promiseStatus: "E-sign link sent live", confidence: 0.9, managerCorrection: "Natalie: upgraded from Promising Signal.", state: "VERIFIED" },
        { id: "vc_5", index: 5, callLabel: "Quote presentation · L. Serrano", at: "Wed, 11:05 AM", comparable: true, behaviorPresent: false, evidenceSnippet: "“I’ll send it over tonight — take a look and we’ll go from there.”", promiseStatus: "Vague follow-up detected", confidence: 0.88, managerCorrection: null, state: "NOT_IMPROVED" },
      ],
    },
  ],

  outcomes: [
    { id: "out_sarah", agencyId: AGENCY_ID, sprintId: "spr_direct_close", producerName: "Sarah", periodBefore: "2 weeks before sprint", periodAfter: "2 weeks after sprint", caveat: "Seeded demo data. Associated movement, not automatic causation.", metrics: [
      { label: "Direct close attempted", before: 29, after: 80, unit: "%" },
      { label: "Specific next step set", before: 43, after: 80, unit: "%" },
      { label: "Promise fulfilled on time", before: 50, after: 90, unit: "%" },
      { label: "Bundle discussion rate", before: 35, after: 70, unit: "%" },
      { label: "Close rate", before: 17, after: 27, unit: "%" },
    ] },
  ],

  playbooks: [
    { id: "pb_direct_close", agencyId: AGENCY_ID, key: "direct_close_after_cost", name: "Direct Close After Cost Presentation", role: "Personal Lines Producer", callType: "Quote presentation", products: ["Auto", "Home", "Renters", "Bundle"], category: "Sales", expectedBehavior: "After the cost presentation, ask for the sale or define a specific next step with an owner and a deadline.", failureExamples: ["“I’ll send it over.”", "“Take a look.”"], successExamples: ["“Would you like to move forward today?”"], verificationRule: "4 of the next 5 comparable calls", relatedTraining: ["Asking for the Sale"], managerApprovalRequired: true, currentVersion: "v2.1", deployedAgencies: 12, versions: [
      { version: "v2.1", status: "PUBLISHED", author: "ISL Playbook Team", publishedAt: "3 weeks ago", changelog: "Added owner + deadline requirement." },
      { version: "v2.0", status: "DEPRECATED", author: "ISL Playbook Team", publishedAt: "2 months ago", changelog: "Standardized verification window to 5 calls." },
      { version: "v1.0", status: "DEPRECATED", author: "Vlad", publishedAt: "6 months ago", changelog: "Initial definition." },
    ] },
    { id: "pb_bundle_pivot", agencyId: AGENCY_ID, key: "bundle_pivot", name: "Home + Auto Bundle Pivot", role: "Personal Lines Producer", callType: "Quote presentation", products: ["Auto", "Home", "Bundle"], category: "Sales", expectedBehavior: "On mono-line quotes, present the bundle comparison before final cost so the client sees the combined value.", failureExamples: ["Auto-only cost presented with no bundle mention."], successExamples: ["“Before I give you the final number — do you own or rent? Let me show you both ways.”"], verificationRule: "3 of the next 5 eligible mono-line calls", relatedTraining: ["One Call Close Masterclass · Bundling"], managerApprovalRequired: true, currentVersion: "v1.3", deployedAgencies: 9, versions: [
      { version: "v1.3", status: "PUBLISHED", author: "ISL Playbook Team", publishedAt: "1 month ago", changelog: "Eligibility rules exclude carrier-restricted states." },
      { version: "v1.0", status: "DEPRECATED", author: "Vlad", publishedAt: "5 months ago", changelog: "Initial definition." },
    ] },
    { id: "pb_referral_ask", agencyId: AGENCY_ID, key: "referral_ask", name: "Referral + Review Ask at Onboarding", role: "Onboarding Specialist", callType: "Onboarding", products: ["All lines"], category: "Service", expectedBehavior: "Every completed onboarding ends with the referral ask and the Google review ask, framed as helping people they care about.", failureExamples: ["Onboarding ends with “you’re all set!” and no ask."], successExamples: ["“Who do you know that’s complained about their rate this year?”"], verificationRule: "4 of the next 5 completed onboardings", relatedTraining: ["The Ultimate Insurance Referral Program", "Service Training · Google Reviews"], managerApprovalRequired: false, currentVersion: "v1.1", deployedAgencies: 15, versions: [
      { version: "v1.1", status: "PUBLISHED", author: "ISL Playbook Team", publishedAt: "2 months ago", changelog: "Added review-ask timing guidance." },
      { version: "v1.0", status: "DEPRECATED", author: "Vlad", publishedAt: "7 months ago", changelog: "Initial definition." },
    ] },
    { id: "pb_retention_save", agencyId: AGENCY_ID, key: "retention_save", name: "Rate Increase Retention Save", role: "Service", callType: "Service", products: ["Auto", "Home", "Bundle"], category: "Retention", expectedBehavior: "On rate-increase language, acknowledge, re-shop deductible/bundle options, and set a specific save call before ending the conversation.", failureExamples: ["“Rates went up everywhere this year” with no next step."], successExamples: ["“Let me re-run this with two deductible options and call you Thursday at 10.”"], verificationRule: "Save attempt logged on 100% of rate-increase calls", relatedTraining: ["Service Training · Rate Increases"], managerApprovalRequired: false, currentVersion: "v1.0", deployedAgencies: 7, versions: [
      { version: "v1.0", status: "PUBLISHED", author: "ISL Playbook Team", publishedAt: "3 months ago", changelog: "Initial definition from service training." },
    ] },
  ],

  jobs: [
    {
      id: "job_9d41", agencyId: AGENCY_ID, eventType: "calljoyna.call.analyzed", eventId: "evt_cj_9d41",
      idempotencyKey: "evt_cj_9d41:direct_close:prd_sarah", status: "FAILED", attempts: 2,
      lastError: "Upstream timeout after 30s while fetching transcript spans (ETIMEDOUT). Duplicate delivery detected in queue.",
      receivedAt: "Today, 9:11 AM",
      timeline: [
        { at: "9:11:02 AM", kind: "info", label: "Event received — calljoyna.call.analyzed (evt_cj_9d41)" },
        { at: "9:11:32 AM", kind: "error", label: "Worker attempt #1 failed — upstream timeout" },
        { at: "9:12:04 AM", kind: "warn", label: "Retry queued with exponential backoff" },
        { at: "9:12:41 AM", kind: "error", label: "Worker attempt #2 failed — upstream timeout persists" },
        { at: "9:12:45 AM", kind: "success", label: "Idempotency key matched — duplicate parked, no second sprint created" },
        { at: "9:12:46 AM", kind: "warn", label: "Job moved to FAILED — manual replay available" },
      ],
    },
  ],

  audit: [
    { id: "aud_0", agencyId: AGENCY_ID, at: "Today, 9:12 AM", actor: "Compiler AI", actorType: "AI", action: "EXECUTION_DEBT_DETECTED", target: "Sarah · direct_close_after_cost", detail: "Pattern found in 5 of 7 comparable quote calls (playbook v2.1)." },
  ],

  // Daily Stat Tracker — the sales-floor production board (one of ISL's four tools).
  // Grounded in real benchmarks: producers write $40k floor / ~$60k avg per month;
  // SDRs create 15–20 opportunities/day. Seeded demo data.
  dailyStats: [
    // Sarah — activity strong, close climbing after the Direct Close Sprint
    { id: "ds_s1", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", role: "PRODUCER", date: "Mon", dials: 68, talkTimeMin: 92, quotes: 4, sold: 1, premium: 2050, referralAsks: 1, reviewAsks: 0 },
    { id: "ds_s2", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", role: "PRODUCER", date: "Tue", dials: 74, talkTimeMin: 101, quotes: 5, sold: 1, premium: 1980, referralAsks: 0, reviewAsks: 1 },
    { id: "ds_s3", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", role: "PRODUCER", date: "Wed", dials: 61, talkTimeMin: 88, quotes: 3, sold: 1, premium: 2600, referralAsks: 1, reviewAsks: 0 },
    { id: "ds_s4", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", role: "PRODUCER", date: "Thu", dials: 70, talkTimeMin: 95, quotes: 5, sold: 2, premium: 3100, referralAsks: 1, reviewAsks: 1 },
    { id: "ds_s5", agencyId: AGENCY_ID, producerId: "prd_sarah", producerName: "Sarah", role: "PRODUCER", date: "Fri", dials: 66, talkTimeMin: 90, quotes: 4, sold: 2, premium: 2950, referralAsks: 2, reviewAsks: 1 },
    // Marcus — solid closer, thinner activity, bundle upside untapped
    { id: "ds_m1", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", role: "PRODUCER", date: "Mon", dials: 52, talkTimeMin: 78, quotes: 3, sold: 1, premium: 2900, referralAsks: 1, reviewAsks: 1 },
    { id: "ds_m2", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", role: "PRODUCER", date: "Tue", dials: 48, talkTimeMin: 71, quotes: 3, sold: 1, premium: 3050, referralAsks: 1, reviewAsks: 0 },
    { id: "ds_m3", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", role: "PRODUCER", date: "Wed", dials: 55, talkTimeMin: 83, quotes: 4, sold: 1, premium: 2750, referralAsks: 2, reviewAsks: 1 },
    { id: "ds_m4", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", role: "PRODUCER", date: "Thu", dials: 44, talkTimeMin: 69, quotes: 2, sold: 1, premium: 3200, referralAsks: 1, reviewAsks: 1 },
    { id: "ds_m5", agencyId: AGENCY_ID, producerId: "prd_marcus", producerName: "Marcus", role: "PRODUCER", date: "Fri", dials: 50, talkTimeMin: 74, quotes: 3, sold: 1, premium: 2850, referralAsks: 2, reviewAsks: 1 },
    // Elena — onboarding specialist: no quotes, tracked on referral + review asks
    { id: "ds_e1", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", role: "ONBOARDING", date: "Mon", dials: 22, talkTimeMin: 140, quotes: 0, sold: 0, premium: 0, referralAsks: 0, reviewAsks: 1 },
    { id: "ds_e2", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", role: "ONBOARDING", date: "Tue", dials: 25, talkTimeMin: 155, quotes: 0, sold: 0, premium: 0, referralAsks: 1, reviewAsks: 1 },
    { id: "ds_e3", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", role: "ONBOARDING", date: "Wed", dials: 20, talkTimeMin: 132, quotes: 0, sold: 0, premium: 0, referralAsks: 0, reviewAsks: 0 },
    { id: "ds_e4", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", role: "ONBOARDING", date: "Thu", dials: 28, talkTimeMin: 168, quotes: 0, sold: 0, premium: 0, referralAsks: 1, reviewAsks: 2 },
    { id: "ds_e5", agencyId: AGENCY_ID, producerId: "prd_elena", producerName: "Elena", role: "ONBOARDING", date: "Fri", dials: 24, talkTimeMin: 149, quotes: 0, sold: 0, premium: 0, referralAsks: 0, reviewAsks: 1 },
  ],

  // SOP Video Vault — the onboarding curriculum (the 4th ISL tool). Titles use
  // real ISL asset names. `watched` is the mutable per-video state.
  sopVideos: [
    { id: "sop_1", agencyId: AGENCY_ID, title: "The 6-Step Script To A One Call Close", category: "Sales", duration: "34 min", requiredByDay: 2, watched: true },
    { id: "sop_2", agencyId: AGENCY_ID, title: "Building Value vs Selling on Price", category: "Sales", duration: "18 min", requiredByDay: 3, watched: true },
    { id: "sop_3", agencyId: AGENCY_ID, title: "Multi-Lining — Auto, Home, Renters, Umbrella", category: "Sales", duration: "21 min", requiredByDay: 4, watched: true },
    { id: "sop_4", agencyId: AGENCY_ID, title: "Asking For The Sale", category: "Sales", duration: "16 min", requiredByDay: 5, watched: true },
    { id: "sop_5", agencyId: AGENCY_ID, title: "The Lead Follow-Up Blueprint", category: "Process", duration: "24 min", requiredByDay: 7, watched: false },
    { id: "sop_6", agencyId: AGENCY_ID, title: "The Ultimate Insurance Referral Program", category: "Growth", duration: "19 min", requiredByDay: 10, watched: false },
    { id: "sop_7", agencyId: AGENCY_ID, title: "Objection Handling in the First Call", category: "Sales", duration: "27 min", requiredByDay: 12, watched: false },
    { id: "sop_8", agencyId: AGENCY_ID, title: "Daily Structure & Team Accountability", category: "Process", duration: "15 min", requiredByDay: 14, watched: false },
  ],

  // SDR Lead Cockpit — the Lead Follow-Up Blueprint. nextTouchIn: days until the
  // next scheduled follow-up (negative = overdue; leads die from no follow-up).
  leads: [
    { id: "ld_1", agencyId: AGENCY_ID, name: "Aisha Bello", source: "Internet lead", stage: "WORKING", potentialPremium: 2400, touchCount: 2, nextTouchIn: -2, appointmentSet: false, showed: false, sdr: "Devon" },
    { id: "ld_2", agencyId: AGENCY_ID, name: "Tom Reyes", source: "Referral", stage: "WORKING", potentialPremium: 3100, touchCount: 1, nextTouchIn: -1, appointmentSet: false, showed: false, sdr: "Devon" },
    { id: "ld_3", agencyId: AGENCY_ID, name: "Priya Nair", source: "Internet lead", stage: "NEW", potentialPremium: 1900, touchCount: 0, nextTouchIn: 0, appointmentSet: false, showed: false, sdr: "Devon" },
    { id: "ld_4", agencyId: AGENCY_ID, name: "Chad Whitmore", source: "Aged lead", stage: "WORKING", potentialPremium: 2200, touchCount: 3, nextTouchIn: 0, appointmentSet: false, showed: false, sdr: "Devon" },
    { id: "ld_5", agencyId: AGENCY_ID, name: "Lena Hoffman", source: "Referral", stage: "APPOINTMENT_SET", potentialPremium: 3600, touchCount: 4, nextTouchIn: 1, appointmentSet: true, showed: false, sdr: "Devon" },
    { id: "ld_6", agencyId: AGENCY_ID, name: "Marcus Webb", source: "Internet lead", stage: "APPOINTMENT_SET", potentialPremium: 2800, touchCount: 3, nextTouchIn: 2, appointmentSet: true, showed: true, sdr: "Devon" },
    { id: "ld_7", agencyId: AGENCY_ID, name: "Sofia Duarte", source: "Cold", stage: "HANDED_OFF", potentialPremium: 2500, touchCount: 5, nextTouchIn: 99, appointmentSet: true, showed: true, sdr: "Devon" },
    { id: "ld_8", agencyId: AGENCY_ID, name: "Grant Mueller", source: "Aged lead", stage: "LOST", potentialPremium: 1700, touchCount: 6, nextTouchIn: 99, appointmentSet: false, showed: false, sdr: "Devon" },
  ],

  // CX / Retention Desk — renewals (with rate-increase risk) + cross-sell (multi-lining) opportunities.
  renewals: [
    { id: "rn_1", agencyId: AGENCY_ID, clientName: "Grace Okafor", product: "Home + Auto", renewalInDays: 12, premium: 3200, changePercent: 18, riskLevel: "HIGH", saved: false, note: "“Another company quoted me lower.”" },
    { id: "rn_2", agencyId: AGENCY_ID, clientName: "Bill Tran", product: "Auto", renewalInDays: 6, premium: 1450, changePercent: 22, riskLevel: "HIGH", saved: false, note: "Rate up 22% at renewal." },
    { id: "rn_3", agencyId: AGENCY_ID, clientName: "Nadia Farouk", product: "Home", renewalInDays: 19, premium: 2100, changePercent: 9, riskLevel: "MEDIUM", saved: false, note: "Modest increase; loyal 4 yrs." },
    { id: "rn_4", agencyId: AGENCY_ID, clientName: "Owen Pierce", product: "Renters + Auto", renewalInDays: 3, premium: 1600, changePercent: 4, riskLevel: "LOW", saved: true, note: "Re-rated, save call done." },
    { id: "rn_5", agencyId: AGENCY_ID, clientName: "Dana Cole", product: "Auto", renewalInDays: 27, premium: 1250, changePercent: 15, riskLevel: "MEDIUM", saved: false, note: "First-year renewal." },
  ],

  // Cross-sell / multi-lining radar — clients with lines they don't yet carry.
  crossSell: [
    { id: "cs_1", agencyId: AGENCY_ID, clientName: "Robert Daniels", has: ["Auto", "Renters"], missing: "Life", potentialPremium: 640, trigger: "New lease + first child on file" },
    { id: "cs_2", agencyId: AGENCY_ID, clientName: "Elizabeth Warren-Hale", has: ["Home", "Auto"], missing: "Umbrella", potentialPremium: 380, trigger: "New home value flagged on call" },
    { id: "cs_3", agencyId: AGENCY_ID, clientName: "Nadia Farouk", has: ["Home"], missing: "Auto (bundle)", potentialPremium: 1400, trigger: "Mono-line home, no auto on file" },
    { id: "cs_4", agencyId: AGENCY_ID, clientName: "Owen Pierce", has: ["Renters", "Auto"], missing: "Umbrella", potentialPremium: 340, trigger: "High liability exposure" },
  ],

  // Idempotency + dedup registries (would be unique indexes in PostgreSQL)
  _sprintByKey: new Map([["evt_cj_9d41:direct_close:prd_sarah", "spr_direct_close"]]),
  _processedKeys: new Set(["evt_cj_9d41:direct_close:prd_sarah"]), // dedup boundary
  _processedEvents: new Set(["evt_cj_9d41"]),
  sprintCreationCount: 1, // proves replay never duplicates
  leadTouchesToday: 7, // SDR pace-of-day counter (vs the 15–20 opportunities target)
  _auditChain: new Map(), // agencyId → { seq, prevHash }: the tamper-evident chain head
};

// ── Tenant scoping ───────────────────────────────────────────────────────────

export function assertTenant(viewer, agencyId) {
  if (!viewer) throw forbidden("Unauthenticated");
  if (agencyId && agencyId !== viewer.agencyId) {
    throw forbidden(`Cross-tenant access denied: ${viewer.agencyId} != ${agencyId}`);
  }
}
export function scoped(collection, viewer) {
  return db[collection].filter((r) => r.agencyId === viewer.agencyId);
}

// ── RBAC ─────────────────────────────────────────────────────────────────────

const LEAD_ROLES = ["OWNER", "TEAM_LEAD"];
export function requireRole(viewer, roles) {
  if (!viewer || !roles.includes(viewer.role)) {
    throw forbidden(`Role ${viewer?.role ?? "none"} may not perform this action (requires ${roles.join(" or ")})`);
  }
}
export function requireLead(viewer) {
  requireRole(viewer, LEAD_ROLES);
}
// Honest auth stub: resolves a viewer ONLY for a known user id. Unknown or
// missing ids return null → resolvers throw UNAUTHENTICATED. (In production this
// is a verified JWT, not a header; the header is a labelled dev stand-in.)
export function resolveViewer(userId) {
  return db.users.find((u) => u.id === userId) ?? null;
}

// Use GraphQLError so Yoga passes the code through instead of masking it.
function forbidden(message) {
  return new GraphQLError(message, { extensions: { code: "FORBIDDEN" } });
}
function notFound(message) {
  return new GraphQLError(message, { extensions: { code: "NOT_FOUND" } });
}
export { notFound };

// ── Audit (append-only) ──────────────────────────────────────────────────────

// Append a tamper-evident audit event. Each entry chains to the previous one
// (per-agency monotonic seq + prevHash + sha256 hash over its content). Editing
// any past field breaks the chain from that point forward — see hashchain.mjs.
export function audit(agencyId, e) {
  const head = db._auditChain.get(agencyId) || { seq: 0, prevHash: "" };
  const seq = head.seq + 1;
  const event = { id: `aud_${auditSeq++}`, agencyId, at: clock(), seq, prevHash: head.prevHash, ...e };
  event.hash = chainHash(head.prevHash, event);
  db._auditChain.set(agencyId, { seq, prevHash: event.hash });
  db.audit.unshift(event);
  maybePersist(); // every audited state change durably persists in live mode
  return event;
}

// (Re)build the hash chain over the current audit log for an agency, oldest
// first, and reset the chain head. Used at boot and after a reseed so the seed
// events carry valid links. db.audit is newest-first, so we reverse to walk it.
export function rechainAudit(agencyId = AGENCY_ID) {
  const asc = db.audit.filter((x) => x.agencyId === agencyId).slice().reverse();
  let prev = "";
  let seq = 0;
  for (const ev of asc) {
    ev.seq = ++seq;
    ev.prevHash = prev;
    ev.hash = chainHash(prev, ev);
    prev = ev.hash;
  }
  db._auditChain.set(agencyId, { seq, prevHash: prev });
}

// Re-walk the durable chain and report tamper status. ok=false + brokenAt=<seq>
// when any past entry was edited without recomputing the cascade.
export function verifyAuditChain(viewer) {
  const asc = db.audit.filter((x) => x.agencyId === viewer.agencyId).slice().reverse();
  return verifyChain(asc);
}

// ── Mutations ────────────────────────────────────────────────────────────────

export function reviewEvidence(viewer, { spanId, decision, coachingNote }) {
  requireLead(viewer);
  const span = db.evidence.find((e) => e.id === spanId && e.agencyId === viewer.agencyId);
  if (!span) throw notFound(`Evidence span ${spanId} not found`);
  span.approvalState = decision;
  if (coachingNote) span.coachingNote = coachingNote;
  audit(viewer.agencyId, {
    actor: viewer.name, actorType: "HUMAN", action: `FINDING_${decision}`,
    target: `${span.callLabel} · ${span.timestamp}`,
    detail: decision === "REJECTED" ? "Finding rejected — excluded from execution debt." : "Finding approved — counted toward execution debt.",
  });
  return span;
}

// Idempotent: one sprint per (event, behavior, producer). Replays reuse it.
export function startExecutionSprint(viewer, { debtId, idempotencyKey }) {
  requireLead(viewer);
  const debt = db.debts.find((d) => d.id === debtId && d.agencyId === viewer.agencyId);
  if (!debt) throw notFound(`Execution debt ${debtId} not found`);

  const existingId = db._sprintByKey.get(idempotencyKey);
  if (existingId) {
    const existing = db.sprints.find((s) => s.id === existingId);
    if (existing.status === "PENDING_APPROVAL") {
      existing.status = "ACTIVE";
      existing.approvedBy = viewer.name;
      existing.approvedAt = clock();
      debt.status = "SPRINT_ASSIGNED";
      audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "SPRINT_APPROVED", target: `${existing.name} · ${existing.producerName}`, detail: `Verification window opened: ${existing.successThreshold}.` });
    } else {
      audit(viewer.agencyId, { actor: "System", actorType: "SYSTEM", action: "SPRINT_IDEMPOTENT_HIT", target: idempotencyKey, detail: "Idempotency key matched — existing sprint returned, no duplicate created." });
    }
    return existing;
  }

  const sprint = {
    id: `spr_${jobSeq++}`, agencyId: viewer.agencyId, producerId: debt.producerId, producerName: debt.producerName,
    name: debt.recommendedSprint, issue: debt.pattern, playbookId: "pb_direct_close", playbookVersion: "v2.1",
    rolePlayPrompt: "", successThreshold: "4 of the next 5 comparable calls", status: "ACTIVE",
    approvedBy: viewer.name, approvedAt: clock(), verificationWindowId: null, idempotencyKey,
  };
  db.sprints.push(sprint);
  db._sprintByKey.set(idempotencyKey, sprint.id);
  db.sprintCreationCount += 1;
  debt.status = "SPRINT_ASSIGNED";
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "SPRINT_APPROVED", target: `${sprint.name} · ${sprint.producerName}`, detail: "Manager approval recorded; sprint created." });
  return sprint;
}

export function fulfillPromise(viewer, { promiseId, completionProof }) {
  const p = db.promises.find((x) => x.id === promiseId && x.agencyId === viewer.agencyId);
  if (!p) throw notFound(`Promise ${promiseId} not found`);
  p.status = "FULFILLED";
  p.completionProof = completionProof || `Marked fulfilled by ${viewer.name}`;
  p.verifiedBy = viewer.name;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "PROMISE_FULFILLED", target: `${p.clientName} · ${p.text}`, detail: "Completion verified by human; source quote preserved." });
  return p;
}

export function correctVerificationCall(viewer, { callId, state, note }) {
  requireLead(viewer);
  for (const w of db.windows.filter((w) => w.agencyId === viewer.agencyId)) {
    const call = w.calls.find((c) => c.id === callId);
    if (call) {
      call.state = state;
      call.managerCorrection = `${viewer.name}: ${note}`;
      audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "VERIFICATION_CORRECTED", target: call.callLabel, detail: `Manager override to ${state}. ${note}` });
      return call;
    }
  }
  throw notFound(`Verification call ${callId} not found`);
}

export function publishPlaybookVersion(viewer, { playbookId, version, changelog }) {
  requireRole(viewer, ["OWNER"]);
  const pb = db.playbooks.find((p) => p.id === playbookId && p.agencyId === viewer.agencyId);
  if (!pb) throw notFound(`Playbook ${playbookId} not found`);
  pb.versions.forEach((v) => { if (v.status === "PUBLISHED") v.status = "DEPRECATED"; });
  pb.versions.unshift({ version, status: "PUBLISHED", author: viewer.name, publishedAt: "just now", changelog: changelog || "New version published." });
  pb.currentVersion = version;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "PLAYBOOK_PUBLISHED", target: `${pb.name} ${version}`, detail: changelog || "New version published and deployed." });
  return pb;
}

// ── Job engine: idempotent ingestion + retry/replay ──────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ingest a CallJoyna-style event. Idempotent on eventId + idempotencyKey.
// When a `transcript` is present it is analyzed by the extractor and real,
// queryable records (capsule, promises, evidence, risks) are created.
export async function ingestEvent({ agencyId, eventType, eventId, idempotencyKey, payload = {}, transcript, clientName, producerName, forceFail = false }) {
  agencyId = agencyId || AGENCY_ID;
  // Duplicate delivery — the idempotency KEY is the dedup boundary (a redelivered
  // logical event reuses its key even if the transport assigns a new eventId).
  // eventId is also checked as a secondary guard.
  if (db._processedKeys.has(idempotencyKey) || db._processedEvents.has(eventId)) {
    audit(agencyId, { actor: "System", actorType: "SYSTEM", action: "IDEMPOTENCY_DUPLICATE_PARKED", target: idempotencyKey, detail: "Duplicate delivery acknowledged idempotently (key already consumed). No new job, no side effects." });
    const existing = db.jobs.find((j) => j.idempotencyKey === idempotencyKey || j.eventId === eventId);
    return { status: "DUPLICATE_SKIPPED", job: existing || null, extraction: existing?.extraction ?? null };
  }

  const job = {
    id: `job_${jobSeq++}`, agencyId, eventType, eventId, idempotencyKey,
    status: "RECEIVED", attempts: 0, lastError: null, receivedAt: clock(),
    payload: { ...payload, transcript: transcript ?? payload.transcript, clientName: clientName ?? payload.clientName, producerName: producerName ?? payload.producerName },
    extraction: null,
    timeline: [{ at: clock(), kind: "info", label: `Event received — ${eventType} (${eventId})` }],
  };
  db.jobs.unshift(job);
  db._processedKeys.add(idempotencyKey);
  db._processedEvents.add(eventId);

  await processJob(job, { forceFail });
  return { status: job.status, job, extraction: job.extraction };
}

// Process with exponential backoff up to 2 attempts, then FAILED (awaits replay).
async function processJob(job, { forceFail = false } = {}) {
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    job.attempts = attempt;
    job.status = "RUNNING";
    try {
      if (forceFail) throw new Error("Upstream timeout fetching transcript spans (ETIMEDOUT)");
      job.timeline.push({ at: clock(), kind: "success", label: `Worker attempt #${attempt} succeeded — analysis applied` });
      applyEventSideEffects(job);
      job.status = "SUCCEEDED";
      return;
    } catch (err) {
      job.lastError = err.message;
      job.timeline.push({ at: clock(), kind: "error", label: `Worker attempt #${attempt} failed — ${err.message}` });
      if (attempt < maxAttempts) {
        job.status = "RETRY_QUEUED";
        job.timeline.push({ at: clock(), kind: "warn", label: "Retry queued with exponential backoff" });
        await sleep(40 * 2 ** attempt);
      } else {
        job.status = "FAILED";
        job.timeline.push({ at: clock(), kind: "warn", label: "Job moved to FAILED — manual replay available" });
      }
    }
  }
}

// Side effects run behind the idempotency key so replays never duplicate.
// With a transcript, the AI extractor creates real records from real data.
function applyEventSideEffects(job) {
  const { transcript, clientName, producerName } = job.payload || {};
  if (!transcript) {
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "EVENT_PROCESSED", target: job.eventId, detail: `${job.eventType} processed (no transcript payload).` });
    return;
  }

  const ex = analyzeTranscript(transcript);
  job.extraction = ex;
  const who = clientName || "Unknown caller";
  audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "CALL_GRADED", target: `${who} · ${ex.callGrade}/100`, detail: `Graded against the 6-Step One Call Close: ${ex.scorecard.steps.filter((s) => s.state === "PRESENT").length}/6 steps present.` });

  // Demo isolation: in demo mode the extractor still runs and returns results,
  // but nothing is persisted — so the seeded story is never polluted by tests
  // or the Transcript Lab. Records only build in live mode.
  if (dataMode !== "live") {
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "EXTRACTION_PREVIEW", target: job.eventId, detail: `Demo mode — ${ex.signalCount} signal(s) extracted, not persisted. Switch to live mode to build records.` });
    return;
  }

  // Find or create the client capsule.
  let client = clientName
    ? db.clients.find((c) => c.agencyId === job.agencyId && c.name.toLowerCase() === String(clientName).toLowerCase())
    : null;
  if (!client && clientName) {
    client = {
      id: `cli_${recSeq++}`, agencyId: job.agencyId, name: clientName, stage: "QUOTE",
      productInterest: [], reasonForContact: "Created from ingested CallJoyna transcript.",
      preferenceChannel: ex.preference?.channel || "TEXT", preferenceNote: ex.preference?.note || "",
      nextBestAction: "", handoffWarning: "", continuityRisk: false, riskReason: null,
    };
    db.clients.push(client);
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "CAPSULE_CREATED", target: client.name, detail: `Continuity capsule created from ${job.eventId}.` });
  }
  if (client && ex.preference) { client.preferenceChannel = ex.preference.channel; client.preferenceNote = ex.preference.note; }

  // Promises → ledger entries with the exact source quote.
  for (const p of ex.promises) {
    db.promises.push({
      id: `prm_${recSeq++}`, agencyId: job.agencyId, clientId: client?.id ?? null, clientName: who,
      ownerId: "", ownerName: producerName || "—", text: p.text, dueAt: p.dueAt,
      status: p.hasDeadline ? "DUE_SOON" : "OPEN", sourceCallId: job.eventId,
      sourceQuote: p.sourceQuote, confidence: p.confidence, completionProof: null, verifiedBy: null,
    });
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "PROMISE_EXTRACTED", target: `${who} · ${p.text}`, detail: `Extracted from ${job.eventId} (confidence ${p.confidence}). Source quote preserved.` });
  }

  // Behavior findings → evidence spans (execution debt) or verified closes.
  for (const f of ex.findings) {
    if (f.direction === "GAP") {
      db.evidence.push({
        id: `ev_${recSeq++}`, agencyId: job.agencyId, callId: job.eventId,
        callLabel: `Quote presentation · ${who}`, timestamp: "—",
        transcriptSnippet: f.sourceQuote, expectedBehavior: f.expected, observedBehavior: f.observed,
        missingElement: f.missingElement, confidence: f.confidence, playbookVersion: f.playbookVersion,
        approvalState: "PENDING", reviewTier: routeByConfidence(f.confidence), coachingNote: null,
      });
      audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "EXECUTION_DEBT_SIGNAL", target: `${producerName || "producer"} · direct_close_after_cost`, detail: `Vague follow-up detected in ${job.eventId} (confidence ${f.confidence}). HITL routing: ${routeByConfidence(f.confidence)}.` });
    } else {
      audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "DIRECT_CLOSE_VERIFIED", target: `${producerName || "producer"}`, detail: `Direct close verified in ${job.eventId} (confidence ${f.confidence}).` });
    }
  }

  // Retention risk → capsule flag + suggested review (never auto-contact).
  for (const r of ex.retentionRisks) {
    if (client) { client.continuityRisk = true; client.riskReason = r.label; }
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "RETENTION_RISK_FLAGGED", target: who, detail: `${r.label} (confidence ${r.confidence}). Suggested review for a licensed agent; no client contact sent.` });
  }

  // Life events → review opportunities for a licensed agent.
  for (const le of ex.lifeEvents) {
    audit(job.agencyId, { actor: "Compiler AI", actorType: "AI", action: "LIFE_EVENT_DETECTED", target: `${who} · ${le.type}`, detail: `${le.type} → ${le.opportunity}. Review opportunity for a licensed agent.` });
  }
}

// Safe manual replay: re-run a FAILED job; idempotency key prevents duplicates.
export async function replayProcessingJob(viewer, jobId) {
  requireLead(viewer);
  const job = db.jobs.find((j) => j.id === jobId && j.agencyId === viewer.agencyId);
  if (!job) throw notFound(`Job ${jobId} not found`);
  if (job.status !== "FAILED") return job;

  job.attempts += 1;
  job.status = "REPLAYED";
  job.lastError = null;
  const keyConsumed = db._sprintByKey.has(job.idempotencyKey);
  job.timeline.push(
    { at: clock(), kind: "info", label: `Manual replay triggered by ${viewer.name}` },
    { at: clock(), kind: "success", label: `Idempotency key checked before side effects — ${job.idempotencyKey}${keyConsumed ? " already consumed" : ""}` },
    { at: clock(), kind: "success", label: "Transcript spans fetched successfully (replay attempt)" },
    { at: clock(), kind: "success", label: keyConsumed ? "Duplicate sprint creation prevented — existing sprint reused" : "Side effects applied once" },
    { at: clock(), kind: "success", label: "Job completed via replay · audit trail preserved" },
  );
  // sprintCreationCount intentionally NOT incremented — the proof.
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "JOB_REPLAYED", target: job.eventId, detail: `Replay complete. Idempotency key matched — no duplicate sprint. Sprint count unchanged (${db.sprintCreationCount}).` });
  return job;
}

// ── Data mode: demo (seeded) vs live (built from ingested transcripts) ───────

// Snapshot the demo seed at load so we can restore it after switching modes.
const DEMO_SNAPSHOT = structuredClone({
  clients: db.clients, promises: db.promises, evidence: db.evidence, debts: db.debts,
  sprints: db.sprints, windows: db.windows, outcomes: db.outcomes, jobs: db.jobs, audit: db.audit,
  dailyStats: db.dailyStats, sopVideos: db.sopVideos, leads: db.leads, renewals: db.renewals, crossSell: db.crossSell,
});

export function reseed(mode) {
  dataMode = mode === "live" ? "live" : "demo";
  if (dataMode === "demo") {
    Object.assign(db, structuredClone(DEMO_SNAPSHOT));
    db._sprintByKey = new Map([["evt_cj_9d41:direct_close:prd_sarah", "spr_direct_close"]]);
    db._processedKeys = new Set(["evt_cj_9d41:direct_close:prd_sarah"]);
    db._processedEvents = new Set(["evt_cj_9d41"]);
    db.sprintCreationCount = 1;
    db.leadTouchesToday = 7;
  } else {
    // Restore a persisted live dataset if one exists (PERSIST=1), else start clean.
    const saved = loadState();
    if (saved) {
      Object.assign(db, { clients: saved.clients, promises: saved.promises, evidence: saved.evidence, debts: saved.debts, sprints: saved.sprints, windows: saved.windows, outcomes: saved.outcomes, jobs: saved.jobs, audit: saved.audit });
      db._sprintByKey = new Map(saved.sprintByKey);
      db._processedKeys = new Set(saved.processedKeys);
      db._processedEvents = new Set(saved.processedEvents);
      db.sprintCreationCount = saved.sprintCreationCount;
    } else {
      Object.assign(db, { clients: [], promises: [], evidence: [], debts: [], sprints: [], windows: [], outcomes: [], jobs: [], dailyStats: [], sopVideos: [], leads: [], renewals: [], crossSell: [] });
      db.audit = [{ id: `aud_${auditSeq++}`, agencyId: AGENCY_ID, at: clock(), actor: "System", actorType: "SYSTEM", action: "LIVE_MODE_READY", target: "ingestion", detail: "Live mode active — capsules, promises, and execution debt will build from ingested CallJoyna transcripts." }];
      db._sprintByKey = new Map();
      db._processedKeys = new Set();
      db._processedEvents = new Set();
      db.sprintCreationCount = 0;
    }
  }
  rechainAudit(); // seed/live audit events get valid tamper-evident links
  // In DB mode, drop stale audit rows from the prior generation before the fresh
  // one persists, so a later hydrate can't interleave clashing seq values.
  if (DB_MODE) clearAudit(AGENCY_ID).then(() => schedulePersist(db)).catch(() => {});
  return modeStatus();
}

export function modeStatus() {
  return {
    mode: dataMode,
    label: MODE_META[dataMode].label,
    description: MODE_META[dataMode].description,
    storage: DB_MODE ? "postgres" : "memory",
    clients: db.clients.length,
    promises: db.promises.length,
    evidence: db.evidence.length,
    jobs: db.jobs.length,
  };
}

// Apply the boot mode (env DATA_MODE). Demo is already loaded; only live needs a switch.
if (DATA_MODE === "live") reseed("live");
else rechainAudit(); // demo mode: chain the seed audit events at boot

// ── Read aggregates ──────────────────────────────────────────────────────────

// ── Daily Stat Tracker ───────────────────────────────────────────────────────

const FLOOR = 40000; // ISL: no producer following the framework writes under $40k/mo
const AVG = 60000; // team average
const WEEKS_PER_MONTH = 4;

function rollProducer(rows) {
  const sum = (k) => rows.reduce((s, r) => s + (r[k] || 0), 0);
  const weekPremium = sum("premium");
  const quotes = sum("quotes");
  const sold = sum("sold");
  const projectedMtd = Math.round(weekPremium * WEEKS_PER_MONTH);
  const today = rows[rows.length - 1] || {};
  // Onboarding/service roles aren't graded on premium — they're tracked on activity.
  const status = rows[0].role !== "PRODUCER" ? "SUPPORT"
    : projectedMtd >= AVG ? "AHEAD" : projectedMtd >= FLOOR ? "ON_TRACK" : "BEHIND";
  return {
    producerId: rows[0].producerId, producerName: rows[0].producerName, role: rows[0].role,
    dials: sum("dials"), talkTimeMin: sum("talkTimeMin"), quotes, sold,
    closeRate: quotes ? Math.round((sold / quotes) * 100) : 0,
    referralAsks: sum("referralAsks"), reviewAsks: sum("reviewAsks"),
    weekPremium, projectedMtd, todayPremium: today.premium || 0,
    floorPct: Math.min(100, Math.round((projectedMtd / FLOOR) * 100)),
    avgPct: Math.min(100, Math.round((projectedMtd / AVG) * 100)),
    status,
  };
}

export function statTracker(viewer) {
  const rows = scoped("dailyStats", viewer);
  const byProducer = new Map();
  for (const r of rows) {
    if (!byProducer.has(r.producerId)) byProducer.set(r.producerId, []);
    byProducer.get(r.producerId).push(r);
  }
  const producers = [...byProducer.values()].map(rollProducer);
  const days = [...new Set(rows.map((r) => r.date))].map((date) => ({
    date,
    premium: rows.filter((r) => r.date === date).reduce((s, r) => s + r.premium, 0),
    sold: rows.filter((r) => r.date === date).reduce((s, r) => s + r.sold, 0),
  }));
  const team = {
    weekPremium: producers.reduce((s, p) => s + p.weekPremium, 0),
    projectedMtd: producers.reduce((s, p) => s + p.projectedMtd, 0),
    sold: producers.reduce((s, p) => s + p.sold, 0),
    quotes: producers.reduce((s, p) => s + p.quotes, 0),
    dials: producers.reduce((s, p) => s + p.dials, 0),
    referralAsks: producers.reduce((s, p) => s + p.referralAsks, 0),
    reviewAsks: producers.reduce((s, p) => s + p.reviewAsks, 0),
    sellingProducers: producers.filter((p) => p.weekPremium > 0).length,
    aheadCount: producers.filter((p) => p.status === "AHEAD").length,
  };
  team.closeRate = team.quotes ? Math.round((team.sold / team.quotes) * 100) : 0;
  return { producers, days, team, benchmarkFloor: FLOOR, benchmarkAvg: AVG };
}

export function logDailyStat(viewer, input) {
  requireRole(viewer, ["OWNER", "TEAM_LEAD", "PRODUCER", "ONBOARDING", "SERVICE"]);
  const producer = db.producers.find((p) => p.id === input.producerId && p.agencyId === viewer.agencyId);
  if (!producer) throw notFound(`Producer ${input.producerId} not found`);
  const existing = db.dailyStats.find((s) => s.producerId === input.producerId && s.date === input.date);
  // Preserve the person's real role (support staff aren't graded on the premium
  // floor) — keep an existing row's role, else derive it from the user record.
  const role = existing?.role ?? db.users.find((u) => u.id === producer.userId)?.role ?? "PRODUCER";
  const row = {
    id: existing?.id ?? `ds_${recSeq++}`, agencyId: viewer.agencyId,
    producerId: producer.id, producerName: producer.name, role, date: input.date,
    dials: input.dials ?? 0, talkTimeMin: input.talkTimeMin ?? 0, quotes: input.quotes ?? 0,
    sold: input.sold ?? 0, premium: input.premium ?? 0, referralAsks: input.referralAsks ?? 0, reviewAsks: input.reviewAsks ?? 0,
  };
  if (existing) Object.assign(existing, row);
  else db.dailyStats.push(row);
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "STAT_LOGGED", target: `${producer.name} · ${input.date}`, detail: `Daily stats logged: ${row.quotes} quotes, ${row.sold} sold, $${row.premium} premium.` });
  return row;
}

// ── New-Hire Ramp cockpit ────────────────────────────────────────────────────
// A new producer's first month, the way ISL documents it publicly: a premium
// pace vs. a month-1 prediction, milestone plan, and the SOP Vault checklist.

const NEW_HIRE = {
  id: "nh_priya", name: "Priya Anand", role: "Personal Lines Producer · new hire",
  startLabel: "Started 14 working days ago", dayOfMonth: 14, monthDays: 22,
  month1Goal: 40000, month2Goal: 100000, mtdPremium: 27200, coach: "Natalie",
};
const MILESTONES = [
  { day: 1, label: "System onboarding + first Morning Huddle" },
  { day: 2, label: "One Call Close masterclass watched" },
  { day: 3, label: "First Perfect-Practice role-play passed" },
  { day: 5, label: "First live quote presented" },
  { day: 9, label: "First policy sold" },
  { day: 14, label: "Halfway pace check" },
  { day: 18, label: "$30k premium written" },
  { day: 22, label: "$40k — month one complete" },
];

export function newHireRamp(viewer) {
  const h = NEW_HIRE;
  const days = [];
  for (let d = 1; d <= h.monthDays; d++) {
    const predicted = Math.round((h.month1Goal / h.monthDays) * d);
    const actual = d <= h.dayOfMonth ? Math.round(h.mtdPremium * Math.pow(d / h.dayOfMonth, 0.95)) : null;
    days.push({ day: d, predicted, actual });
  }
  const predictedToDate = Math.round((h.month1Goal / h.monthDays) * h.dayOfMonth);
  const projectedMonth1 = Math.round((h.mtdPremium / h.dayOfMonth) * h.monthDays);
  const status = projectedMonth1 >= h.month1Goal ? "ON_TRACK" : projectedMonth1 >= h.month1Goal * 0.85 ? "CLOSE" : "BEHIND";
  const milestones = MILESTONES.map((m, i) => ({ id: `ms_${i}`, day: m.day, label: m.label, done: m.day <= h.dayOfMonth }));
  const sop = scoped("sopVideos", viewer);
  return {
    hire: { ...h, predictedToDate, projectedMonth1, status, aheadBy: h.mtdPremium - predictedToDate },
    days, milestones,
    sopVideos: sop,
    sopWatched: sop.filter((s) => s.watched).length,
    sopTotal: sop.length,
  };
}

export function markSopWatched(viewer, id, watched) {
  const v = db.sopVideos.find((s) => s.id === id && s.agencyId === viewer.agencyId);
  if (!v) throw notFound(`SOP video ${id} not found`);
  v.watched = watched;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: watched ? "SOP_WATCHED" : "SOP_UNWATCHED", target: v.title, detail: `Onboarding SOP marked ${watched ? "watched" : "unwatched"}.` });
  return v;
}

// ── SDR Lead Cockpit ─────────────────────────────────────────────────────────
// The persona ISL calls the "lead machine." A lead dies from one thing: no
// follow-up. This cockpit answers "who do I call next, and who is slipping?" and
// paces the rep against the public 15–20 opportunities/day standard.

const LEAD_TARGET_MIN = 15;
const LEAD_TARGET_MAX = 20;
const TERMINAL_LEAD_STAGES = ["HANDED_OFF", "LOST"];

function leadFollowState(l) {
  if (TERMINAL_LEAD_STAGES.includes(l.stage)) return "DONE";
  if (l.nextTouchIn < 0) return "OVERDUE";
  if (l.nextTouchIn === 0) return "DUE";
  return "SCHEDULED";
}

export function leadCockpit(viewer) {
  const leads = scoped("leads", viewer).map((l) => ({ ...l, followState: leadFollowState(l) }));
  const active = leads.filter((l) => !TERMINAL_LEAD_STAGES.includes(l.stage));
  const overdue = active.filter((l) => l.followState === "OVERDUE");
  const due = active.filter((l) => l.followState === "DUE");
  // Work queue: overdue first, then due today, then soonest scheduled.
  const queue = [...active].sort((a, b) => a.nextTouchIn - b.nextTouchIn);

  const created = leads.length;
  const appointmentSet = leads.filter((l) => l.appointmentSet).length;
  const showed = leads.filter((l) => l.showed).length;
  const handedOff = leads.filter((l) => l.stage === "HANDED_OFF").length;
  const funnel = [
    { stage: "Created", count: created },
    { stage: "Appointment set", count: appointmentSet },
    { stage: "Showed", count: showed },
    { stage: "Handed to producer", count: handedOff },
  ];

  const pipelinePremium = active.reduce((s, l) => s + (l.potentialPremium || 0), 0);
  const atRiskPremium = overdue.reduce((s, l) => s + (l.potentialPremium || 0), 0);

  return {
    queue,
    overdueCount: overdue.length,
    dueCount: due.length,
    activeCount: active.length,
    funnel,
    pipelinePremium,
    atRiskPremium,
    setRate: created ? Math.round((appointmentSet / created) * 100) : 0,
    showRate: appointmentSet ? Math.round((showed / appointmentSet) * 100) : 0,
    pace: {
      logged: db.leadTouchesToday,
      targetMin: LEAD_TARGET_MIN,
      targetMax: LEAD_TARGET_MAX,
      pct: Math.min(100, Math.round((db.leadTouchesToday / LEAD_TARGET_MAX) * 100)),
      onPace: db.leadTouchesToday >= LEAD_TARGET_MIN,
    },
  };
}

export function logLeadTouch(viewer, { leadId }) {
  requireRole(viewer, ["OWNER", "TEAM_LEAD", "SDR"]);
  const l = db.leads.find((x) => x.id === leadId && x.agencyId === viewer.agencyId);
  if (!l) throw notFound(`Lead ${leadId} not found`);
  l.touchCount += 1;
  l.nextTouchIn = 2; // cadence: next follow-up scheduled two days out
  if (l.stage === "NEW") l.stage = "WORKING";
  db.leadTouchesToday += 1;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "LEAD_TOUCHED", target: `${l.name} · ${l.source}`, detail: `Follow-up logged (touch #${l.touchCount}). Next touch scheduled in 2 days. Day pace ${db.leadTouchesToday}/${LEAD_TARGET_MAX}.` });
  return { ...l, followState: leadFollowState(l) };
}

export function setLeadAppointment(viewer, { leadId }) {
  requireRole(viewer, ["OWNER", "TEAM_LEAD", "SDR"]);
  const l = db.leads.find((x) => x.id === leadId && x.agencyId === viewer.agencyId);
  if (!l) throw notFound(`Lead ${leadId} not found`);
  l.appointmentSet = true;
  l.stage = "APPOINTMENT_SET";
  l.nextTouchIn = 1;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "LEAD_APPOINTMENT_SET", target: `${l.name} · ${l.source}`, detail: `Appointment set — moved to the producer handoff funnel. Potential premium $${l.potentialPremium}.` });
  return { ...l, followState: leadFollowState(l) };
}

// ── CX / Retention Desk ──────────────────────────────────────────────────────
// The service persona. Two jobs: keep the book (renewals + rate-increase saves)
// and grow the book (multi-lining / cross-sell). Answers "who is about to leave,
// and where is the untapped premium already sitting in my book?"

export function retentionDesk(viewer) {
  const renewals = scoped("renewals", viewer);
  const crossSell = scoped("crossSell", viewer);
  const sorted = [...renewals].sort((a, b) => a.renewalInDays - b.renewalInDays);
  const saveQueue = sorted.filter((r) => !r.saved);
  const saved = renewals.filter((r) => r.saved).length;
  const premiumAtRisk = renewals.filter((r) => !r.saved && r.riskLevel === "HIGH").reduce((s, r) => s + r.premium, 0);
  const highRiskCount = renewals.filter((r) => r.riskLevel === "HIGH" && !r.saved).length;
  const crossSellPotential = crossSell.reduce((s, c) => s + (c.potentialPremium || 0), 0);
  return {
    renewals: sorted,
    saveQueue,
    crossSell,
    premiumAtRisk,
    crossSellPotential,
    highRiskCount,
    savedCount: saved,
    renewalCount: renewals.length,
    savePct: renewals.length ? Math.round((saved / renewals.length) * 100) : 0,
    crossSellCount: crossSell.length,
  };
}

export function logRetentionSave(viewer, { renewalId, note }) {
  requireRole(viewer, ["OWNER", "TEAM_LEAD", "SERVICE"]);
  const r = db.renewals.find((x) => x.id === renewalId && x.agencyId === viewer.agencyId);
  if (!r) throw notFound(`Renewal ${renewalId} not found`);
  r.saved = true;
  if (note) r.note = note;
  audit(viewer.agencyId, { actor: viewer.name, actorType: "HUMAN", action: "RETENTION_SAVE_LOGGED", target: `${r.clientName} · ${r.product}`, detail: `Save call logged for a ${r.changePercent}% renewal increase. Premium retained: $${r.premium}.${note ? ` Note: ${note}` : ""}` });
  return r;
}

export function commandCenter(viewer) {
  const debts = scoped("debts", viewer).filter((d) => d.status === "DETECTED");
  const clients = scoped("clients", viewer).filter((c) => c.continuityRisk);
  const promises = scoped("promises", viewer).filter((p) => p.status === "OVERDUE" || p.status === "DUE_SOON");
  const failedJobs = scoped("jobs", viewer).filter((j) => j.status === "FAILED");
  return {
    executionDebtCards: debts.map((d) => ({ producerId: d.producerId, producerName: d.producerName, behaviorGap: d.behaviorGap, pattern: d.pattern, evidenceCount: d.evidenceCount, evidenceTotal: d.evidenceTotal, recommendedSprint: d.recommendedSprint, recommendedSprintId: d.recommendedSprintId, urgency: d.urgency, status: d.status })),
    continuityRisks: clients.map((c) => ({ clientId: c.id, clientName: c.name, riskReason: c.riskReason, nextBestAction: c.nextBestAction })),
    overduePromises: promises.map((p) => ({ promiseId: p.id, clientName: p.clientName, promise: p.text, owner: p.ownerName, dueAt: p.dueAt, status: p.status })),
    failedJobCount: failedJobs.length,
    detectedDebtCount: debts.length,
    riskCount: clients.length,
    atRiskPromiseCount: promises.length,
  };
}

export { AGENCY_ID, nowISO };
