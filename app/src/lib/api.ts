// ─────────────────────────────────────────────────────────────────────────────
// GraphQL API client. The UI runs fully on the seeded in-memory store by
// default (offline demo). When VITE_API_URL is set (or the server is detected
// on :4000), these helpers let the same screens talk to the real backend —
// same schema, same tenant scoping, same RBAC.
// ─────────────────────────────────────────────────────────────────────────────

export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:4000";

export interface GqlResult<T> {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
}

/** Run a GraphQL operation as a given user (RBAC role derives from the id). */
export async function gql<T = unknown>(
  query: string,
  variables: Record<string, unknown> = {},
  userId = "usr_natalie",
  signal?: AbortSignal,
): Promise<GqlResult<T>> {
  const res = await fetch(`${API_URL}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-user-id": userId },
    body: JSON.stringify({ query, variables }),
    signal,
  });
  return res.json();
}

/** Health probe — used by the Ops Console to show live backend status. */
export async function health(signal?: AbortSignal): Promise<{ ok: boolean; ts?: string }> {
  try {
    const res = await fetch(`${API_URL}/health`, { signal });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

/** Fire a real CallJoyna-style event at the webhook. Returns the ingest result. */
export async function sendCallJoynaEvent(body: {
  eventId: string;
  idempotencyKey: string;
  eventType?: string;
  forceFail?: boolean;
}): Promise<{ status: string; jobId: string | null; attempts: number; note: string } | null> {
  try {
    const res = await fetch(`${API_URL}/events/calljoyna`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return null;
  }
}

// ── Typed shapes for the live-wired screens ──────────────────────────────────
export interface LiveCommandCenter {
  executionDebtCards: { producerId: string; producerName: string; behaviorGap: string; pattern: string; evidenceCount: number; evidenceTotal: number; recommendedSprint: string; recommendedSprintId: string; urgency: string; status: string }[];
  continuityRisks: { clientId: string; clientName: string; riskReason: string; nextBestAction: string }[];
  overduePromises: { promiseId: string; clientName: string; promise: string; owner: string; dueAt: string; status: string }[];
  failedJobCount: number;
  detectedDebtCount: number;
  riskCount: number;
  atRiskPromiseCount: number;
}
export interface LivePromise {
  id: string; clientName: string; ownerName: string; text: string; dueAt: string;
  status: string; sourceCallId: string | null; sourceQuote: string | null;
  confidence: number | null; completionProof: string | null; verifiedBy: string | null;
}

/** Command Center aggregate from the live API (null if offline/unauth). */
export async function fetchCommandCenter(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveCommandCenter | null> {
  const r = await gql<{ agencyCommandCenter: LiveCommandCenter }>(
    `query($id:ID!){ agencyCommandCenter(agencyId:$id){
      executionDebtCards{ producerId producerName behaviorGap pattern evidenceCount evidenceTotal recommendedSprint recommendedSprintId urgency status }
      continuityRisks{ clientId clientName riskReason nextBestAction }
      overduePromises{ promiseId clientName promise owner dueAt status }
      failedJobCount detectedDebtCount riskCount atRiskPromiseCount } }`,
    { id: agencyId }, "usr_natalie", signal,
  ).catch(() => ({ data: undefined }));
  return r.data?.agencyCommandCenter ?? null;
}

/** Promise ledger from the live API (null if offline/unauth). */
export async function fetchPromises(signal?: AbortSignal): Promise<LivePromise[] | null> {
  const r = await gql<{ promises: LivePromise[] }>(
    `{ promises{ id clientName ownerName text dueAt status sourceCallId sourceQuote confidence completionProof verifiedBy } }`,
    {}, "usr_natalie", signal,
  ).catch(() => ({ data: undefined }));
  return r.data?.promises ?? null;
}

/** Fulfill a promise on the live backend. */
export async function fulfillPromiseLive(promiseId: string, proof: string): Promise<boolean> {
  const r = await gql(`mutation($id:ID!,$p:String!){ fulfillPromise(input:{promiseId:$id,completionProof:$p}){ status } }`, { id: promiseId, p: proof }).catch(() => ({ errors: [{}] }));
  return !("errors" in r && r.errors);
}

// ── More live-wired screens ──────────────────────────────────────────────────
export interface LiveEvidence {
  id: string; callLabel: string; timestamp: string; transcriptSnippet: string;
  expectedBehavior: string; observedBehavior: string; missingElement: string;
  confidence: number; playbookVersion: string; approvalState: string; coachingNote: string | null;
  reviewTier: string | null;
}
export interface LiveProducer {
  id: string; name: string; tenureMonths: number; callsThisWeek: number; quotesThisWeek: number;
  premiumMTD: number | null; closeRate: number; expectedCloseRate: number; headline: string;
  executionDebts: { id: string; behaviorGap: string; pattern: string; evidenceCount: number; evidenceTotal: number; urgency: string; status: string; recommendedSprint: string; recommendedSprintId: string }[];
}
export interface LivePlaybook {
  id: string; key: string; name: string; role: string; callType: string; products: string[]; category: string;
  expectedBehavior: string; failureExamples: string[]; successExamples: string[]; verificationRule: string;
  relatedTraining: string[]; managerApprovalRequired: boolean; currentVersion: string; deployedAgencies: number;
  versions: { version: string; status: string; author: string; publishedAt: string; changelog: string }[];
}
export interface LiveAudit { id: string; at: string; actor: string; actorType: string; action: string; target: string; detail: string }

const safe = <T,>(p: Promise<GqlResult<T>>) => p.catch(() => ({ data: undefined } as GqlResult<T>));

export async function fetchProducer(id: string, signal?: AbortSignal): Promise<LiveProducer | null> {
  const r = await safe(gql<{ producer: LiveProducer }>(
    `query($id:ID!){ producer(id:$id){ id name tenureMonths callsThisWeek quotesThisWeek premiumMTD closeRate expectedCloseRate headline
      executionDebts{ id behaviorGap pattern evidenceCount evidenceTotal urgency status recommendedSprint recommendedSprintId } } }`,
    { id }, "usr_natalie", signal));
  return r.data?.producer ?? null;
}
export async function fetchDebtEvidence(debtId: string, signal?: AbortSignal): Promise<LiveEvidence[] | null> {
  const r = await safe(gql<{ executionDebt: { evidence: LiveEvidence[] } }>(
    `query($id:ID!){ executionDebt(id:$id){ evidence{ id callLabel timestamp transcriptSnippet expectedBehavior observedBehavior missingElement confidence playbookVersion approvalState coachingNote reviewTier } } }`,
    { id: debtId }, "usr_natalie", signal));
  return r.data?.executionDebt?.evidence ?? null;
}
export async function reviewEvidenceLive(spanId: string, decision: string, coachingNote?: string): Promise<boolean> {
  const r = await safe(gql(`mutation($id:ID!,$d:String!,$n:String){ reviewEvidence(input:{spanId:$id,decision:$d,coachingNote:$n}){ approvalState } }`, { id: spanId, d: decision, n: coachingNote ?? null }));
  return !r.errors;
}
export async function startSprintLive(debtId: string, idempotencyKey: string): Promise<boolean> {
  const r = await safe(gql(`mutation($d:ID!,$k:String!){ startExecutionSprint(input:{debtId:$d,idempotencyKey:$k}){ status approvedBy } }`, { d: debtId, k: idempotencyKey }));
  return !r.errors;
}
export async function fetchPlaybooks(signal?: AbortSignal): Promise<LivePlaybook[] | null> {
  const r = await safe(gql<{ playbooks: LivePlaybook[] }>(
    `{ playbooks{ id key name role callType products category expectedBehavior failureExamples successExamples verificationRule relatedTraining managerApprovalRequired currentVersion deployedAgencies versions{ version status author publishedAt changelog } } }`,
    {}, "usr_natalie", signal));
  return r.data?.playbooks ?? null;
}
export async function publishPlaybookLive(playbookId: string, version: string, changelog: string): Promise<{ ok: boolean; error?: string }> {
  const r = await safe(gql(`mutation($id:ID!,$v:String!,$c:String){ publishPlaybookVersion(input:{playbookId:$id,version:$v,changelog:$c}){ currentVersion } }`, { id: playbookId, v: version, c: changelog }, "usr_vlad"));
  return { ok: !r.errors, error: r.errors?.[0]?.message };
}
export async function fetchAuditTrail(signal?: AbortSignal): Promise<LiveAudit[] | null> {
  const r = await safe(gql<{ auditTrail: LiveAudit[] }>(`{ auditTrail(first:60){ id at actor actorType action target detail } }`, {}, "usr_natalie", signal));
  return r.data?.auditTrail ?? null;
}

export interface LiveInterval { point: number; lo: number; hi: number }
export interface LiveWindowStats {
  successes: number; n: number; targetRate: number;
  wilson: LiveInterval; anytime: LiveInterval;
  decision: string; rationale: string;
}
export interface LiveVerificationWindow {
  id: string; producerName: string; behavior: string; requiredCallCount: number; successThreshold: number; status: string;
  calls: { id: string; index: number; callLabel: string; at: string; comparable: boolean; behaviorPresent: boolean | null; evidenceSnippet: string | null; promiseStatus: string | null; confidence: number | null; managerCorrection: string | null; state: string }[];
  stats: LiveWindowStats;
}
export async function fetchVerificationWindow(id: string, signal?: AbortSignal): Promise<LiveVerificationWindow | null> {
  const r = await safe(gql<{ verificationWindow: LiveVerificationWindow }>(
    `query($id:ID!){ verificationWindow(id:$id){ id producerName behavior requiredCallCount successThreshold status
      calls{ id index callLabel at comparable behaviorPresent evidenceSnippet promiseStatus confidence managerCorrection state }
      stats{ successes n targetRate decision rationale wilson{ point lo hi } anytime{ point lo hi } } } }`,
    { id }, "usr_natalie", signal));
  return r.data?.verificationWindow ?? null;
}

/** Tamper-evident audit chain status (ok / brokenAt) from the live backend. */
export interface LiveAuditChain { ok: boolean; length: number; brokenAt: number | null }
export async function verifyAuditChainLive(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveAuditChain | null> {
  const r = await safe(gql<{ verifyAuditChain: LiveAuditChain }>(
    `query($id:ID!){ verifyAuditChain(agencyId:$id){ ok length brokenAt } }`,
    { id: agencyId }, "usr_natalie", signal));
  return r.data?.verifyAuditChain ?? null;
}

export interface LiveOutcome {
  id: string; producerName: string; periodBefore: string; periodAfter: string; caveat: string;
  metrics: { label: string; before: number; after: number; unit: string }[];
}
export async function fetchOutcome(id: string, signal?: AbortSignal): Promise<LiveOutcome | null> {
  const r = await safe(gql<{ outcomeSnapshot: LiveOutcome }>(
    `query($id:ID!){ outcomeSnapshot(id:$id){ id producerName periodBefore periodAfter caveat metrics{ label before after unit } } }`,
    { id }, "usr_natalie", signal));
  return r.data?.outcomeSnapshot ?? null;
}

export interface LiveClient {
  id: string; name: string; stage: string; productInterest: string[]; reasonForContact: string | null;
  preferenceChannel: string; preferenceNote: string | null; emotionalState: string | null; currentConcern: string | null;
  nextBestAction: string | null; handoffWarning: string | null; continuityRisk: boolean; riskReason: string | null;
  documents: { name: string; uploadedAt: string }[]; openQuestions: string[];
  journey: { id: string; label: string; detail: string | null; at: string | null; state: string }[];
  lastSummary: { callId: string; at: string; producerName: string; summary: string; extractedBy: string; confidence: number | null; approvedBy: string | null } | null;
  promises: LivePromise[];
}
export async function fetchClient(id: string, signal?: AbortSignal): Promise<LiveClient | null> {
  const r = await safe(gql<{ client: LiveClient }>(
    `query($id:ID!){ client(id:$id){ id name stage productInterest reasonForContact preferenceChannel preferenceNote emotionalState currentConcern nextBestAction handoffWarning continuityRisk riskReason
      documents{ name uploadedAt } openQuestions
      journey{ id label detail at state }
      lastSummary{ callId at producerName summary extractedBy confidence approvedBy }
      promises{ id clientName ownerName text dueAt status sourceCallId sourceQuote confidence completionProof verifiedBy } } }`,
    { id }, "usr_natalie", signal));
  return r.data?.client ?? null;
}

// ── Daily Stat Tracker ───────────────────────────────────────────────────────
export interface LiveStatTracker {
  producers: { producerId: string; producerName: string; role: string; dials: number; talkTimeMin: number; quotes: number; sold: number; closeRate: number; referralAsks: number; reviewAsks: number; weekPremium: number; projectedMtd: number; todayPremium: number; floorPct: number; avgPct: number; status: string }[];
  days: { date: string; premium: number; sold: number }[];
  team: { weekPremium: number; projectedMtd: number; sold: number; quotes: number; closeRate: number; dials: number; referralAsks: number; reviewAsks: number; sellingProducers: number; aheadCount: number };
  benchmarkFloor: number; benchmarkAvg: number;
}
export async function fetchStatTracker(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveStatTracker | null> {
  const r = await safe(gql<{ statTracker: LiveStatTracker }>(
    `query($id:ID!){ statTracker(agencyId:$id){
      producers{ producerId producerName role dials talkTimeMin quotes sold closeRate referralAsks reviewAsks weekPremium projectedMtd todayPremium floorPct avgPct status }
      days{ date premium sold } team{ weekPremium projectedMtd sold quotes closeRate dials referralAsks reviewAsks sellingProducers aheadCount } benchmarkFloor benchmarkAvg } }`,
    { id: agencyId }, "usr_natalie", signal));
  return r.data?.statTracker ?? null;
}
export async function logDailyStatLive(input: { producerId: string; date: string; dials?: number; quotes?: number; sold?: number; premium?: number; referralAsks?: number; reviewAsks?: number }): Promise<boolean> {
  const r = await safe(gql(`mutation($i:LogDailyStatInput!){ logDailyStat(input:$i){ id premium } }`, { i: input }));
  return !r.errors;
}

// ── New-Hire Ramp + SOP Vault ────────────────────────────────────────────────
export interface LiveNewHireRamp {
  hire: { id: string; name: string; role: string; startLabel: string; dayOfMonth: number; monthDays: number; month1Goal: number; month2Goal: number; mtdPremium: number; predictedToDate: number; projectedMonth1: number; aheadBy: number; status: string; coach: string };
  days: { day: number; predicted: number; actual: number | null }[];
  milestones: { id: string; day: number; label: string; done: boolean }[];
  sopVideos: { id: string; title: string; category: string; duration: string; requiredByDay: number; watched: boolean }[];
  sopWatched: number; sopTotal: number;
}
export async function fetchNewHireRamp(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveNewHireRamp | null> {
  const r = await safe(gql<{ newHireRamp: LiveNewHireRamp }>(
    `query($id:ID!){ newHireRamp(agencyId:$id){
      hire{ id name role startLabel dayOfMonth monthDays month1Goal month2Goal mtdPremium predictedToDate projectedMonth1 aheadBy status coach }
      days{ day predicted actual } milestones{ id day label done }
      sopVideos{ id title category duration requiredByDay watched } sopWatched sopTotal } }`,
    { id: agencyId }, "usr_natalie", signal));
  return r.data?.newHireRamp ?? null;
}
export async function markSopWatchedLive(id: string, watched: boolean): Promise<boolean> {
  const r = await safe(gql(`mutation($id:ID!,$w:Boolean!){ markSopWatched(id:$id,watched:$w){ id watched } }`, { id, w: watched }));
  return !r.errors;
}

// ── SDR Lead Cockpit ─────────────────────────────────────────────────────────
export interface LiveLead {
  id: string; name: string; source: string; stage: string; potentialPremium: number;
  touchCount: number; nextTouchIn: number; appointmentSet: boolean; showed: boolean; sdr: string; followState: string;
}
export interface LiveLeadCockpit {
  queue: LiveLead[];
  funnel: { stage: string; count: number }[];
  overdueCount: number; dueCount: number; activeCount: number;
  pipelinePremium: number; atRiskPremium: number; setRate: number; showRate: number;
  pace: { logged: number; targetMin: number; targetMax: number; pct: number; onPace: boolean };
}
export async function fetchLeadCockpit(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveLeadCockpit | null> {
  const r = await safe(gql<{ leadCockpit: LiveLeadCockpit }>(
    `query($id:ID!){ leadCockpit(agencyId:$id){
      queue{ id name source stage potentialPremium touchCount nextTouchIn appointmentSet showed sdr followState }
      funnel{ stage count } overdueCount dueCount activeCount pipelinePremium atRiskPremium setRate showRate
      pace{ logged targetMin targetMax pct onPace } } }`,
    { id: agencyId }, "usr_devon", signal));
  return r.data?.leadCockpit ?? null;
}
export async function logLeadTouchLive(leadId: string): Promise<boolean> {
  const r = await safe(gql(`mutation($i:LogLeadTouchInput!){ logLeadTouch(input:$i){ id touchCount followState } }`, { i: { leadId } }, "usr_devon"));
  return !r.errors;
}
export async function setLeadAppointmentLive(leadId: string): Promise<boolean> {
  const r = await safe(gql(`mutation($i:SetLeadAppointmentInput!){ setLeadAppointment(input:$i){ id stage followState } }`, { i: { leadId } }, "usr_devon"));
  return !r.errors;
}

// ── CX / Retention Desk ──────────────────────────────────────────────────────
export interface LiveRenewal {
  id: string; clientName: string; product: string; renewalInDays: number;
  premium: number; changePercent: number; riskLevel: string; saved: boolean; note: string | null;
}
export interface LiveCrossSell { id: string; clientName: string; has: string[]; missing: string; potentialPremium: number; trigger: string }
export interface LiveRetentionDesk {
  renewals: LiveRenewal[]; saveQueue: LiveRenewal[]; crossSell: LiveCrossSell[];
  premiumAtRisk: number; crossSellPotential: number; highRiskCount: number;
  savedCount: number; renewalCount: number; savePct: number; crossSellCount: number;
}
export async function fetchRetentionDesk(agencyId = "agy_cherchenko_demo", signal?: AbortSignal): Promise<LiveRetentionDesk | null> {
  const r = await safe(gql<{ retentionDesk: LiveRetentionDesk }>(
    `query($id:ID!){ retentionDesk(agencyId:$id){
      renewals{ id clientName product renewalInDays premium changePercent riskLevel saved note }
      saveQueue{ id clientName product renewalInDays premium changePercent riskLevel saved note }
      crossSell{ id clientName has missing potentialPremium trigger }
      premiumAtRisk crossSellPotential highRiskCount savedCount renewalCount savePct crossSellCount } }`,
    { id: agencyId }, "usr_renata", signal));
  return r.data?.retentionDesk ?? null;
}
export async function logRetentionSaveLive(renewalId: string, note?: string): Promise<boolean> {
  const r = await safe(gql(`mutation($i:LogRetentionSaveInput!){ logRetentionSave(input:$i){ id saved } }`, { i: { renewalId, note: note ?? null } }, "usr_renata"));
  return !r.errors;
}

// ── Compiler Copilot (RAG assistant) ─────────────────────────────────────────
export interface LiveCitation { n: number; id: string; title: string; type: string; route: string; snippet: string; score: number }
export interface LiveAssistantAnswer {
  answer: string; citations: LiveCitation[];
  retrievedCount: number; confidence: number; method: string; engine: string;
  suggestions: string[]; nextRoute: string | null;
}
export interface ChatTurn { role: "user" | "assistant"; content: string }
export async function askCompilerLive(question: string, history: ChatTurn[] = [], agencyId = "agy_cherchenko_demo", userId = "usr_natalie", signal?: AbortSignal): Promise<LiveAssistantAnswer | null> {
  const r = await safe(gql<{ askCompiler: LiveAssistantAnswer }>(
    `query($id:ID!,$q:String!,$h:[ChatTurnInput!]){ askCompiler(agencyId:$id,question:$q,history:$h){
      answer retrievedCount confidence method engine suggestions nextRoute
      citations{ n id title type route snippet score } } }`,
    { id: agencyId, q: question, h: history }, userId, signal));
  return r.data?.askCompiler ?? null;
}

export interface LiveAiStatus { enabled: boolean; provider: string; chatModel: string; embedModel: string; ready: boolean }
export async function fetchAiStatus(signal?: AbortSignal): Promise<LiveAiStatus | null> {
  const r = await safe(gql<{ aiStatus: LiveAiStatus }>(`{ aiStatus{ enabled provider chatModel embedModel ready } }`, {}, "usr_natalie", signal));
  return r.data?.aiStatus ?? null;
}

// Ready-made operations mirroring the backend schema — handy for wiring any
// screen to live data without hand-writing queries at the call site.
export const OPS = {
  commandCenter: `query($id:ID!){ agencyCommandCenter(agencyId:$id){
    executionDebtCards{ producerName behaviorGap evidenceCount recommendedSprint urgency }
    continuityRisks{ clientName riskReason nextBestAction }
    overduePromises{ clientName promise owner dueAt }
    failedJobCount } }`,
  processingJobs: `query{ processingJobs{ id eventId status attempts idempotencyKey receivedAt
    timeline{ at kind label } } sprintCreationCount }`,
  replayJob: `mutation($id:ID!){ replayProcessingJob(jobId:$id){ id status attempts } }`,
  auditTrail: `query{ auditTrail(first:40){ id at actor actorType action target detail } }`,
} as const;
