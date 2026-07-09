// ─────────────────────────────────────────────────────────────────────────────
// Executable GraphQL schema — typeDefs + resolvers over the tenant store.
// Every resolver is tenant-scoped via ctx.viewer; mutations are role-guarded
// and write to the append-only audit log.
// ─────────────────────────────────────────────────────────────────────────────

import { createSchema } from "graphql-yoga";
import { GraphQLError } from "graphql";
import {
  db, scoped, assertTenant, commandCenter, requireRole,
  reviewEvidence, startExecutionSprint, fulfillPromise,
  correctVerificationCall, publishPlaybookVersion, replayProcessingJob,
  ingestEvent, notFound, modeStatus, reseed, statTracker, logDailyStat,
  newHireRamp, markSopWatched,
  leadCockpit, logLeadTouch, setLeadAppointment,
  retentionDesk, logRetentionSave,
  verifyAuditChain,
} from "./store.mjs";
import { evaluateWindow } from "./stats.mjs";
import { answerQuestion } from "./rag.mjs";
import { aiInfo, isAiReady } from "./aiprovider.mjs";

const typeDefs = /* GraphQL */ `
  enum Role { OWNER TEAM_LEAD PRODUCER SERVICE ONBOARDING SDR }

  type User { id: ID! name: String! title: String role: Role! agencyId: ID! }
  type Agency { id: ID! name: String! location: String states: [String!]! productLines: [String!]! plan: String! }

  type ClientDocument { name: String! uploadedAt: String! }
  type JourneyStep { id: ID! label: String! detail: String at: String state: String! }
  type ConversationSummary { callId: ID! at: String! producerName: String! summary: String! extractedBy: String! confidence: Float approvedBy: String }
  type Client {
    id: ID! name: String! stage: String!
    productInterest: [String!]! reasonForContact: String
    preferenceChannel: String! preferenceNote: String
    emotionalState: String currentConcern: String
    nextBestAction: String handoffWarning: String
    continuityRisk: Boolean! riskReason: String
    documents: [ClientDocument!]!
    openQuestions: [String!]!
    journey: [JourneyStep!]!
    lastSummary: ConversationSummary
    promises: [Promise!]!
  }

  type Promise {
    id: ID! clientName: String! ownerName: String!
    text: String! dueAt: String! status: String!
    sourceCallId: ID sourceQuote: String confidence: Float
    completionProof: String verifiedBy: String
  }

  type Producer {
    id: ID! name: String! tenureMonths: Int
    callsThisWeek: Int! quotesThisWeek: Int! premiumMTD: Int
    closeRate: Float! expectedCloseRate: Float! headline: String
    executionDebts: [ExecutionDebt!]!
  }

  type EvidenceSpan {
    id: ID! callLabel: String! timestamp: String!
    transcriptSnippet: String! expectedBehavior: String!
    observedBehavior: String! missingElement: String!
    confidence: Float! playbookVersion: String!
    approvalState: String! coachingNote: String
    reviewTier: String
  }

  type ExecutionDebt {
    id: ID! producerName: String! behaviorGap: String! pattern: String
    evidenceCount: Int! evidenceTotal: Int! urgency: String! status: String!
    recommendedSprint: String! recommendedSprintId: ID!
    evidence: [EvidenceSpan!]!
  }

  type ExecutionSprint {
    id: ID! name: String! producerName: String! issue: String
    playbookVersion: String! successThreshold: String! status: String!
    approvedBy: String approvedAt: String idempotencyKey: String!
    verificationWindow: VerificationWindow
  }

  type VerificationCall {
    id: ID! index: Int! callLabel: String! at: String!
    comparable: Boolean! behaviorPresent: Boolean
    evidenceSnippet: String promiseStatus: String
    confidence: Float managerCorrection: String state: String!
  }
  type Interval { point: Float! lo: Float! hi: Float! }
  type WindowStats {
    successes: Int! n: Int! targetRate: Float!
    wilson: Interval! anytime: Interval!
    decision: String! rationale: String!
  }
  type VerificationWindow {
    id: ID! producerName: String! behavior: String!
    requiredCallCount: Int! successThreshold: Int! status: String!
    calls: [VerificationCall!]!
    stats: WindowStats!
  }

  type OutcomeMetric { label: String! before: Float! after: Float! unit: String! }
  type OutcomeSnapshot { id: ID! producerName: String! periodBefore: String! periodAfter: String! caveat: String! metrics: [OutcomeMetric!]! }

  type PlaybookVersion { version: String! status: String! author: String publishedAt: String changelog: String }
  type Playbook {
    id: ID! key: String! name: String! role: String callType: String
    products: [String!]! category: String expectedBehavior: String!
    failureExamples: [String!]! successExamples: [String!]!
    verificationRule: String relatedTraining: [String!]!
    managerApprovalRequired: Boolean! currentVersion: String! deployedAgencies: Int!
    versions: [PlaybookVersion!]!
  }

  type JobTimelineEntry { at: String! kind: String! label: String! }
  type ProcessingJob {
    id: ID! eventType: String! eventId: String! idempotencyKey: String!
    status: String! attempts: Int! lastError: String receivedAt: String!
    timeline: [JobTimelineEntry!]!
  }

  type AuditEvent { id: ID! at: String! actor: String! actorType: String! action: String! target: String! detail: String seq: Int hash: String prevHash: String }
  type AuditChainStatus { ok: Boolean! length: Int! brokenAt: Int }

  # ── Compiler Copilot (RAG assistant) ───────────────────────────────────────
  type Citation { n: Int! id: ID! title: String! type: String! route: String! snippet: String! score: Float! }
  type AssistantAnswer {
    answer: String! citations: [Citation!]!
    retrievedCount: Int! confidence: Float! method: String! engine: String!
    suggestions: [String!]! nextRoute: String
  }
  input ChatTurnInput { role: String! content: String! }
  type AiStatus { enabled: Boolean! provider: String! chatModel: String! embedModel: String! ready: Boolean! }

  type ExecutionDebtCard { producerId: ID! producerName: String! behaviorGap: String! pattern: String evidenceCount: Int! evidenceTotal: Int! recommendedSprint: String! recommendedSprintId: ID! urgency: String! status: String! }
  type ContinuityRiskCard { clientId: ID! clientName: String! riskReason: String! nextBestAction: String! }
  type OverduePromiseCard { promiseId: ID! clientName: String! promise: String! owner: String! dueAt: String! status: String! }
  type AgencyCommandCenter {
    executionDebtCards: [ExecutionDebtCard!]!
    continuityRisks: [ContinuityRiskCard!]!
    overduePromises: [OverduePromiseCard!]!
    failedJobCount: Int!
    detectedDebtCount: Int!
    riskCount: Int!
    atRiskPromiseCount: Int!
  }

  type ExtractedPromise { text: String! dueAt: String! hasDeadline: Boolean! sourceQuote: String! confidence: Float! }
  type ExtractedFinding { behaviorKey: String! direction: String! expected: String observed: String missingElement: String sourceQuote: String! confidence: Float! playbookVersion: String }
  type ExtractedRisk { label: String! sourceQuote: String! confidence: Float! }
  type ExtractedLifeEvent { type: String! opportunity: String! sourceQuote: String! confidence: Float! }
  type ExtractedPreference { channel: String! note: String! confidence: Float! }
  type ScorecardStep { key: String! name: String! weight: Int! state: String! score: Int! evidence: String }
  type Scorecard { grade: Int! steps: [ScorecardStep!]! }
  type Extraction {
    method: String! summary: String! signalCount: Int!
    callGrade: Int! scorecard: Scorecard!
    promises: [ExtractedPromise!]!
    findings: [ExtractedFinding!]!
    retentionRisks: [ExtractedRisk!]!
    lifeEvents: [ExtractedLifeEvent!]!
    preference: ExtractedPreference
  }
  type IngestResult { status: String! job: ProcessingJob extraction: Extraction }

  type DataMode { mode: String! label: String! description: String! storage: String! clients: Int! promises: Int! evidence: Int! jobs: Int! }

  # ── Daily Stat Tracker ─────────────────────────────────────────────────────
  type ProducerStat {
    producerId: ID! producerName: String! role: String!
    dials: Int! talkTimeMin: Int! quotes: Int! sold: Int! closeRate: Int!
    referralAsks: Int! reviewAsks: Int!
    weekPremium: Int! projectedMtd: Int! todayPremium: Int!
    floorPct: Int! avgPct: Int! status: String!
  }
  type StatDay { date: String! premium: Int! sold: Int! }
  type StatTeam {
    weekPremium: Int! projectedMtd: Int! sold: Int! quotes: Int! closeRate: Int!
    dials: Int! referralAsks: Int! reviewAsks: Int! sellingProducers: Int! aheadCount: Int!
  }
  type StatTracker {
    producers: [ProducerStat!]! days: [StatDay!]! team: StatTeam!
    benchmarkFloor: Int! benchmarkAvg: Int!
  }
  type DailyStat { id: ID! producerId: ID! producerName: String! date: String! dials: Int! quotes: Int! sold: Int! premium: Int! referralAsks: Int! reviewAsks: Int! }

  # ── New-Hire Ramp + SOP Video Vault ────────────────────────────────────────
  type NewHire { id: ID! name: String! role: String! startLabel: String! dayOfMonth: Int! monthDays: Int! month1Goal: Int! month2Goal: Int! mtdPremium: Int! predictedToDate: Int! projectedMonth1: Int! aheadBy: Int! status: String! coach: String! }
  type RampDay { day: Int! predicted: Int! actual: Int }
  type Milestone { id: ID! day: Int! label: String! done: Boolean! }
  type SopVideo { id: ID! title: String! category: String! duration: String! requiredByDay: Int! watched: Boolean! }
  type NewHireRamp { hire: NewHire! days: [RampDay!]! milestones: [Milestone!]! sopVideos: [SopVideo!]! sopWatched: Int! sopTotal: Int! }

  # ── SDR Lead Cockpit ───────────────────────────────────────────────────────
  type Lead {
    id: ID! name: String! source: String! stage: String!
    potentialPremium: Int! touchCount: Int! nextTouchIn: Int!
    appointmentSet: Boolean! showed: Boolean! sdr: String! followState: String!
  }
  type FunnelStage { stage: String! count: Int! }
  type LeadPace { logged: Int! targetMin: Int! targetMax: Int! pct: Int! onPace: Boolean! }
  type LeadCockpit {
    queue: [Lead!]! funnel: [FunnelStage!]!
    overdueCount: Int! dueCount: Int! activeCount: Int!
    pipelinePremium: Int! atRiskPremium: Int!
    setRate: Int! showRate: Int! pace: LeadPace!
  }

  # ── CX / Retention Desk ────────────────────────────────────────────────────
  type Renewal {
    id: ID! clientName: String! product: String! renewalInDays: Int!
    premium: Int! changePercent: Int! riskLevel: String! saved: Boolean! note: String
  }
  type CrossSell { id: ID! clientName: String! has: [String!]! missing: String! potentialPremium: Int! trigger: String! }
  type RetentionDesk {
    renewals: [Renewal!]! saveQueue: [Renewal!]! crossSell: [CrossSell!]!
    premiumAtRisk: Int! crossSellPotential: Int!
    highRiskCount: Int! savedCount: Int! renewalCount: Int! savePct: Int! crossSellCount: Int!
  }

  type Query {
    viewer: User
    agency(id: ID!): Agency
    agencyCommandCenter(agencyId: ID!): AgencyCommandCenter!
    client(id: ID!): Client
    clients: [Client!]!
    promises(status: String): [Promise!]!
    producer(id: ID!): Producer
    producers: [Producer!]!
    executionDebt(id: ID!): ExecutionDebt
    sprint(id: ID!): ExecutionSprint
    verificationWindow(id: ID!): VerificationWindow
    outcomeSnapshot(id: ID!): OutcomeSnapshot
    playbooks: [Playbook!]!
    processingJobs(status: String): [ProcessingJob!]!
    auditTrail(first: Int): [AuditEvent!]!
    verifyAuditChain(agencyId: ID!): AuditChainStatus!
    sprintCreationCount: Int!
    evidenceSpans: [EvidenceSpan!]!
    dataMode: DataMode!
    statTracker(agencyId: ID!): StatTracker!
    newHireRamp(agencyId: ID!): NewHireRamp!
    leadCockpit(agencyId: ID!): LeadCockpit!
    retentionDesk(agencyId: ID!): RetentionDesk!
    askCompiler(agencyId: ID!, question: String!, history: [ChatTurnInput!]): AssistantAnswer!
    aiStatus: AiStatus!
  }

  input ReviewEvidenceInput { spanId: ID! decision: String! coachingNote: String }
  input StartSprintInput { debtId: ID! idempotencyKey: String! }
  input FulfillPromiseInput { promiseId: ID! completionProof: String }
  input CorrectVerificationInput { callId: ID! state: String! note: String! }
  input PublishPlaybookInput { playbookId: ID! version: String! changelog: String }
  input IngestEventInput { eventType: String! eventId: String! idempotencyKey: String! transcript: String clientName: String producerName: String forceFail: Boolean }
  input LogDailyStatInput { producerId: ID! date: String! dials: Int quotes: Int sold: Int premium: Int referralAsks: Int reviewAsks: Int talkTimeMin: Int }
  input LogLeadTouchInput { leadId: ID! }
  input SetLeadAppointmentInput { leadId: ID! }
  input LogRetentionSaveInput { renewalId: ID! note: String }

  type Mutation {
    reviewEvidence(input: ReviewEvidenceInput!): EvidenceSpan!
    startExecutionSprint(input: StartSprintInput!): ExecutionSprint!
    fulfillPromise(input: FulfillPromiseInput!): Promise!
    correctVerificationCall(input: CorrectVerificationInput!): VerificationCall!
    publishPlaybookVersion(input: PublishPlaybookInput!): Playbook!
    replayProcessingJob(jobId: ID!): ProcessingJob!
    ingestCallJoynaEvent(input: IngestEventInput!): IngestResult!
    setDataMode(mode: String!): DataMode!
    logDailyStat(input: LogDailyStatInput!): DailyStat!
    markSopWatched(id: ID!, watched: Boolean!): SopVideo!
    logLeadTouch(input: LogLeadTouchInput!): Lead!
    setLeadAppointment(input: SetLeadAppointmentInput!): Lead!
    logRetentionSave(input: LogRetentionSaveInput!): Renewal!
  }
`;

const byId = (coll, id, viewer) => scoped(coll, viewer).find((r) => r.id === id);

const resolvers = {
  Query: {
    viewer: (_p, _a, ctx) => ctx.viewer,
    agency: (_p, { id }, ctx) => { assertTenant(ctx.viewer, id); return db.agencies.find((a) => a.id === id); },
    agencyCommandCenter: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return commandCenter(ctx.viewer); },
    client: (_p, { id }, ctx) => byId("clients", id, ctx.viewer),
    clients: (_p, _a, ctx) => scoped("clients", ctx.viewer),
    promises: (_p, { status }, ctx) => scoped("promises", ctx.viewer).filter((p) => !status || p.status === status),
    producer: (_p, { id }, ctx) => byId("producers", id, ctx.viewer),
    producers: (_p, _a, ctx) => scoped("producers", ctx.viewer),
    executionDebt: (_p, { id }, ctx) => byId("debts", id, ctx.viewer),
    sprint: (_p, { id }, ctx) => byId("sprints", id, ctx.viewer),
    verificationWindow: (_p, { id }, ctx) => byId("windows", id, ctx.viewer),
    outcomeSnapshot: (_p, { id }, ctx) => byId("outcomes", id, ctx.viewer),
    playbooks: (_p, _a, ctx) => scoped("playbooks", ctx.viewer),
    processingJobs: (_p, { status }, ctx) => scoped("jobs", ctx.viewer).filter((j) => !status || j.status === status),
    auditTrail: (_p, { first = 50 }, ctx) => scoped("audit", ctx.viewer).slice(0, first),
    verifyAuditChain: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return verifyAuditChain(ctx.viewer); },
    sprintCreationCount: () => db.sprintCreationCount,
    evidenceSpans: (_p, _a, ctx) => scoped("evidence", ctx.viewer),
    dataMode: () => modeStatus(),
    statTracker: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return statTracker(ctx.viewer); },
    newHireRamp: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return newHireRamp(ctx.viewer); },
    leadCockpit: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return leadCockpit(ctx.viewer); },
    retentionDesk: (_p, { agencyId }, ctx) => { assertTenant(ctx.viewer, agencyId); return retentionDesk(ctx.viewer); },
    askCompiler: (_p, { agencyId, question, history }, ctx) => { assertTenant(ctx.viewer, agencyId); return answerQuestion(ctx.viewer, question, history || []); },
    aiStatus: async () => { const info = aiInfo(); return { ...info, ready: await isAiReady() }; },
  },

  Mutation: {
    reviewEvidence: (_p, { input }, ctx) => reviewEvidence(ctx.viewer, input),
    startExecutionSprint: (_p, { input }, ctx) => startExecutionSprint(ctx.viewer, input),
    fulfillPromise: (_p, { input }, ctx) => fulfillPromise(ctx.viewer, input),
    correctVerificationCall: (_p, { input }, ctx) => correctVerificationCall(ctx.viewer, input),
    publishPlaybookVersion: (_p, { input }, ctx) => publishPlaybookVersion(ctx.viewer, input),
    replayProcessingJob: (_p, { jobId }, ctx) => replayProcessingJob(ctx.viewer, jobId),
    ingestCallJoynaEvent: async (_p, { input }, ctx) => {
      assertTenant(ctx.viewer, ctx.viewer.agencyId);
      return ingestEvent({ agencyId: ctx.viewer.agencyId, ...input });
    },
    setDataMode: (_p, { mode }, ctx) => {
      requireRole(ctx.viewer, ["OWNER"]);
      return reseed(mode);
    },
    logDailyStat: (_p, { input }, ctx) => logDailyStat(ctx.viewer, input),
    markSopWatched: (_p, { id, watched }, ctx) => markSopWatched(ctx.viewer, id, watched),
    logLeadTouch: (_p, { input }, ctx) => logLeadTouch(ctx.viewer, input),
    setLeadAppointment: (_p, { input }, ctx) => setLeadAppointment(ctx.viewer, input),
    logRetentionSave: (_p, { input }, ctx) => logRetentionSave(ctx.viewer, input),
  },

  // Field resolvers for nested relationships
  Client: {
    promises: (c) => db.promises.filter((p) => p.clientId === c.id),
  },
  Producer: {
    executionDebts: (p) => db.debts.filter((d) => d.producerId === p.id),
  },
  ExecutionDebt: {
    evidence: (d) => db.evidence.filter((e) => d.evidenceSpanIds.includes(e.id)),
  },
  ExecutionSprint: {
    verificationWindow: (s) => db.windows.find((w) => w.id === s.verificationWindowId) ?? null,
  },
  VerificationWindow: {
    // Computed live from the calls — Wilson interval + anytime-valid decision,
    // replacing the naive "N of M" threshold. targetRate 0.5 = provably-majority.
    stats: (w) => evaluateWindow(w.calls, 0.5),
  },
};

// Authentication gate: every resolver except `viewer` requires an authenticated
// viewer. A missing/unknown x-user-id yields ctx.viewer === null → UNAUTHENTICATED.
const AUTH_EXEMPT = new Set(["viewer"]);
for (const kind of ["Query", "Mutation"]) {
  for (const [field, fn] of Object.entries(resolvers[kind])) {
    if (AUTH_EXEMPT.has(field)) continue;
    resolvers[kind][field] = (parent, args, ctx, info) => {
      if (!ctx.viewer) {
        throw new GraphQLError("Unauthenticated — provide a valid x-user-id (dev auth stub).", { extensions: { code: "UNAUTHENTICATED" } });
      }
      return fn(parent, args, ctx, info);
    };
  }
}

export const schema = createSchema({ typeDefs, resolvers });
export { notFound };
