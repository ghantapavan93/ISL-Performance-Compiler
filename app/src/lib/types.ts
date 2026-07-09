// ─────────────────────────────────────────────────────────────────────────────
// ISL Performance Compiler — domain types
// Mirrors the PostgreSQL schema in /server/schema.sql and the GraphQL SDL in
// /server/schema.graphql. Tenant-ready: every root entity carries agencyId.
// ─────────────────────────────────────────────────────────────────────────────

export type Role = "OWNER" | "TEAM_LEAD" | "PRODUCER" | "SERVICE" | "ONBOARDING" | "SDR";

export interface Agency {
  id: string;
  name: string;
  location: string;
  productLines: string[];
  states: string[];
  plan: "PILOT" | "GROWTH" | "ENTERPRISE";
}

export interface User {
  id: string;
  agencyId: string;
  name: string;
  role: Role;
  title: string;
  initials: string;
  photo?: string;
}

export interface ClientPreference {
  channel: "EMAIL" | "TEXT" | "CALL";
  note: string;
}

export interface Client {
  id: string;
  agencyId: string;
  name: string;
  photo?: string;
  stage: "QUOTE" | "INTAKE_COMPLETE" | "PENDING_DECISION" | "ONBOARDING" | "ACTIVE";
  productInterest: string[];
  reasonForContact: string;
  preference: ClientPreference;
  emotionalState: string;
  currentConcern: string;
  documents: { name: string; uploadedAt: string }[];
  openQuestions: string[];
  nextBestAction: string;
  handoffWarning: string;
  continuityRisk: boolean;
  riskReason?: string;
  journey: JourneyStep[];
  lastSummary: ConversationSummary;
}

export interface JourneyStep {
  id: string;
  label: string;
  detail: string;
  at: string;
  state: "done" | "current" | "next";
}

export interface ConversationSummary {
  callId: string;
  at: string;
  producerName: string;
  summary: string;
  extractedBy: "AI" | "HUMAN";
  confidence: number;
  approvedBy?: string;
}

export type PromiseStatus = "OPEN" | "DUE_SOON" | "OVERDUE" | "FULFILLED" | "ESCALATED";

export interface AgencyPromise {
  id: string;
  agencyId: string;
  clientId: string;
  clientName: string;
  ownerId: string;
  ownerName: string;
  text: string;
  dueAt: string;
  dueLabel: string;
  status: PromiseStatus;
  sourceCallId: string;
  sourceQuote: string;
  confidence: number;
  escalation?: string;
  completionProof?: string;
  verifiedBy?: string;
  patternNote?: string;
}

export interface Producer {
  id: string;
  agencyId: string;
  userId: string;
  name: string;
  initials: string;
  photo?: string;
  tenureMonths: number;
  callsThisWeek: number;
  quotesThisWeek: number;
  premiumMTD?: number; // monthly premium written — the currency ISL benchmarks in
  closeRate: number;
  expectedCloseRate: number;
  activityPace: "AHEAD" | "ON_PACE" | "BEHIND";
  headline: string;
}

export interface Call {
  id: string;
  agencyId: string;
  producerId: string;
  clientName: string;
  type: "QUOTE_PRESENTATION" | "FOLLOW_UP" | "SERVICE" | "ONBOARDING";
  at: string;
  durationMin: number;
  comparable: boolean;
  source: "CALLJOYNA_EVENT";
}

export interface EvidenceSpan {
  id: string;
  callId: string;
  callLabel: string;
  at: string;
  timestamp: string;
  transcriptSnippet: string;
  expectedBehavior: string;
  observedBehavior: string;
  missingElement: string;
  confidence: number;
  playbookVersion: string;
  approvalState: "PENDING" | "APPROVED" | "EDITED" | "REJECTED";
  reviewTier?: "AUTO_ACCEPT" | "STANDARD_REVIEW" | "ESCALATE";
  coachingNote?: string;
}

export interface BehaviorDefinition {
  id: string;
  key: string;
  name: string;
  description: string;
  playbookId: string;
}

export interface ExecutionDebt {
  id: string;
  agencyId: string;
  producerId: string;
  producerName: string;
  behaviorGap: string;
  pattern: string;
  premiumAtRisk: number; // est. monthly premium leaking from this behavior (seeded)
  premiumBasis: string; // how the figure is derived, for transparency
  evidenceCount: number;
  evidenceTotal: number;
  recommendedSprintId: string;
  recommendedSprint: string;
  urgency: "HIGH" | "MEDIUM" | "LOW";
  status: "DETECTED" | "SPRINT_ASSIGNED" | "VERIFYING" | "RESOLVED";
  detectedAt: string;
  evidenceSpanIds: string[];
}

export interface TrainingAsset {
  id: string;
  title: string;
  source: "ISL_MASTERCLASS" | "SOP_VAULT" | "ROLE_PLAY";
  duration: string;
}

export type SprintStatus = "PENDING_APPROVAL" | "ACTIVE" | "VERIFYING" | "COMPLETED";

export interface ExecutionSprint {
  id: string;
  agencyId: string;
  producerId: string;
  producerName: string;
  name: string;
  issue: string;
  playbookId: string;
  playbookVersion: string;
  trainingAssets: TrainingAsset[];
  rolePlayPrompt: string;
  verificationWindowId: string;
  successThreshold: string;
  status: SprintStatus;
  approvedBy?: string;
  approvedAt?: string;
  idempotencyKey: string;
}

export type VerificationCallState =
  | "VERIFIED"
  | "PROMISING_SIGNAL"
  | "NOT_IMPROVED"
  | "INSUFFICIENT_EVIDENCE"
  | "NEEDS_MANAGER_REVIEW"
  | "AWAITING_CALL";

export interface VerificationCall {
  id: string;
  index: number;
  callLabel: string;
  clientName: string;
  at: string;
  comparable: boolean;
  behaviorPresent: boolean | null;
  evidenceSnippet: string;
  promiseStatus: string;
  confidence: number | null;
  managerCorrection?: string;
  state: VerificationCallState;
}

export interface VerificationWindow {
  id: string;
  sprintId: string;
  producerName: string;
  behavior: string;
  requiredCallCount: number;
  successThreshold: number;
  calls: VerificationCall[];
  status: "OPEN" | "MET" | "MISSED";
}

export interface OutcomeMetric {
  label: string;
  before: number;
  after: number;
  unit: "%" | "x";
}

export interface OutcomeSnapshot {
  id: string;
  sprintId: string;
  producerName: string;
  periodBefore: string;
  periodAfter: string;
  metrics: OutcomeMetric[];
  weekly: { week: string; directClose: number; nextStep: number; closeRate: number }[];
  caveat: string;
}

export interface PlaybookVersion {
  version: string;
  publishedAt: string;
  author: string;
  changelog: string;
  status: "DRAFT" | "PUBLISHED" | "DEPRECATED";
}

export interface Playbook {
  id: string;
  key: string;
  name: string;
  role: string;
  callType: string;
  products: string[];
  expectedBehavior: string;
  failureExamples: string[];
  successExamples: string[];
  verificationRule: string;
  relatedTraining: string[];
  managerApprovalRequired: boolean;
  versions: PlaybookVersion[];
  currentVersion: string;
  deployedAgencies: number;
  category: string;
}

export type JobStatus = "SUCCEEDED" | "FAILED" | "RETRY_QUEUED" | "REPLAYED" | "DUPLICATE_SKIPPED";

export interface ProcessingJob {
  id: string;
  agencyId: string;
  eventType: string;
  eventId: string;
  idempotencyKey: string;
  status: JobStatus;
  attempts: number;
  lastError?: string;
  receivedAt: string;
  timeline: { at: string; label: string; kind: "info" | "error" | "success" | "warn" }[];
}

export interface AuditEvent {
  id: string;
  agencyId: string;
  at: string;
  actor: string;
  actorType: "AI" | "HUMAN" | "SYSTEM";
  action: string;
  target: string;
  detail: string;
}

export interface RolloutStep {
  id: string;
  label: string;
  detail: string;
  state: "complete" | "active" | "pending";
}

export interface FeatureFlag {
  key: string;
  label: string;
  enabled: boolean;
  scope: string;
}
