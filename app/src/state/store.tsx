/* eslint-disable react-refresh/only-export-components */
// ─────────────────────────────────────────────────────────────────────────────
// Demo state store. In production this state lives in PostgreSQL behind the
// GraphQL API (see /server). Here, the same mutations run against seeded data
// so the whole demo loop — approve evidence → approve sprint → verify → replay
// a failed event — is interactive, and every decision appends an AuditEvent.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useReducer, type ReactNode } from "react";
import type {
  AgencyPromise, AuditEvent, EvidenceSpan, ExecutionDebt, ExecutionSprint,
  ProcessingJob, User,
} from "../lib/types";
import {
  evidenceSpans as seedEvidence, executionDebts as seedDebts,
  sprints as seedSprints, processingJobs as seedJobs,
  seedAuditEvents, promises as seedPromises, users,
} from "../lib/seed";

interface DemoState {
  viewer: User;
  evidence: EvidenceSpan[];
  debts: ExecutionDebt[];
  sprints: ExecutionSprint[];
  jobs: ProcessingJob[];
  promises: AgencyPromise[];
  audit: AuditEvent[];
  sprintCreationCount: number; // proves idempotency: replay must not increment past 1
}

type Action =
  | { type: "SET_VIEWER"; userId: string }
  | { type: "EVIDENCE_DECISION"; id: string; decision: "APPROVED" | "REJECTED" | "EDITED"; note?: string }
  | { type: "APPROVE_SPRINT"; sprintId: string }
  | { type: "FULFILL_PROMISE"; promiseId: string }
  | { type: "REPLAY_JOB"; jobId: string }
  | { type: "SIMULATE_DUPLICATE"; jobId: string };

let auditSeq = 100;
const now = () => "Today, " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function audit(state: DemoState, e: Omit<AuditEvent, "id" | "agencyId" | "at">): AuditEvent[] {
  return [{ id: `aud_${auditSeq++}`, agencyId: "agy_cherchenko_demo", at: now(), ...e }, ...state.audit];
}

const initial: DemoState = {
  viewer: users[1], // Natalie (Team Lead) — the demo's operating role
  evidence: seedEvidence,
  debts: seedDebts,
  sprints: seedSprints,
  jobs: seedJobs,
  promises: seedPromises,
  audit: seedAuditEvents,
  sprintCreationCount: 1,
};

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "SET_VIEWER": {
      const viewer = users.find((u) => u.id === action.userId) ?? state.viewer;
      return { ...state, viewer };
    }

    case "EVIDENCE_DECISION": {
      const evidence = state.evidence.map((e) =>
        e.id === action.id ? { ...e, approvalState: action.decision, coachingNote: action.note ?? e.coachingNote } : e,
      );
      const span = state.evidence.find((e) => e.id === action.id);
      return {
        ...state,
        evidence,
        audit: audit(state, {
          actor: state.viewer.name,
          actorType: "HUMAN",
          action: `FINDING_${action.decision}`,
          target: span ? `${span.callLabel} · ${span.timestamp}` : action.id,
          detail:
            action.decision === "REJECTED"
              ? "Finding rejected by reviewer — excluded from execution debt evidence. AI confidence recorded for model feedback."
              : action.decision === "EDITED"
                ? `Finding edited by reviewer. ${action.note ?? ""}`
                : "Finding approved — counted toward execution debt evidence.",
        }),
      };
    }

    case "APPROVE_SPRINT": {
      const sprints = state.sprints.map((s) =>
        s.id === action.sprintId
          ? { ...s, status: "ACTIVE" as const, approvedBy: state.viewer.name, approvedAt: now() }
          : s,
      );
      const debts = state.debts.map((d) =>
        d.recommendedSprintId === action.sprintId ? { ...d, status: "SPRINT_ASSIGNED" as const } : d,
      );
      const s = state.sprints.find((x) => x.id === action.sprintId);
      return {
        ...state,
        sprints,
        debts,
        audit: audit(state, {
          actor: state.viewer.name,
          actorType: "HUMAN",
          action: "SPRINT_APPROVED",
          target: s ? `${s.name} · ${s.producerName}` : action.sprintId,
          detail: `Manager approval recorded. Verification window opened: ${s?.successThreshold ?? ""}.`,
        }),
      };
    }

    case "FULFILL_PROMISE": {
      const promises = state.promises.map((p) =>
        p.id === action.promiseId
          ? {
              ...p,
              status: "FULFILLED" as const,
              dueLabel: "Fulfilled",
              completionProof: `Marked fulfilled by ${state.viewer.name} · ${now()}`,
              verifiedBy: state.viewer.name,
            }
          : p,
      );
      const p = state.promises.find((x) => x.id === action.promiseId);
      return {
        ...state,
        promises,
        audit: audit(state, {
          actor: state.viewer.name,
          actorType: "HUMAN",
          action: "PROMISE_FULFILLED",
          target: p ? `${p.clientName} · ${p.text}` : action.promiseId,
          detail: "Completion verified by human. Source quote and fulfillment proof preserved in ledger.",
        }),
      };
    }

    case "REPLAY_JOB": {
      const job = state.jobs.find((j) => j.id === action.jobId);
      if (!job || job.status !== "FAILED") return state;
      const t = now().replace("Today, ", "");
      const jobs = state.jobs.map((j) =>
        j.id === action.jobId
          ? {
              ...j,
              status: "REPLAYED" as const,
              attempts: j.attempts + 1,
              lastError: undefined,
              timeline: [
                ...j.timeline,
                { at: t, label: `Manual replay triggered by ${state.viewer.name}`, kind: "info" as const },
                { at: t, label: "Idempotency key checked before side effects — evt_cj_9d41:direct_close:prd_sarah already consumed", kind: "success" as const },
                { at: t, label: "Transcript spans fetched successfully (attempt #3)", kind: "success" as const },
                { at: t, label: "Duplicate sprint creation prevented — existing Direct Close Sprint reused", kind: "success" as const },
                { at: t, label: "Job completed via replay · audit trail preserved", kind: "success" as const },
              ],
            }
          : j,
      );
      return {
        ...state,
        jobs,
        // sprintCreationCount intentionally NOT incremented — that's the proof.
        audit: audit(state, {
          actor: state.viewer.name,
          actorType: "HUMAN",
          action: "JOB_REPLAYED",
          target: job.eventId,
          detail:
            "Manual replay of failed CallJoyna event. Idempotency key matched — no duplicate sprint created. Sprint count unchanged (1).",
        }),
      };
    }

    case "SIMULATE_DUPLICATE": {
      const job = state.jobs.find((j) => j.id === action.jobId);
      if (!job) return state;
      const t = now().replace("Today, ", "");
      const jobs = state.jobs.map((j) =>
        j.id === action.jobId
          ? {
              ...j,
              timeline: [
                ...j.timeline,
                { at: t, label: "Duplicate event delivery simulated (sender retry)", kind: "warn" as const },
                { at: t, label: "Idempotency key matched — event acknowledged and skipped, zero side effects", kind: "success" as const },
              ],
            }
          : j,
      );
      return {
        ...state,
        jobs,
        audit: audit(state, {
          actor: "System",
          actorType: "SYSTEM",
          action: "IDEMPOTENCY_DUPLICATE_PARKED",
          target: job.eventId,
          detail: "Simulated duplicate delivery acknowledged idempotently. No new jobs, findings, or sprints created.",
        }),
      };
    }

    default:
      return state;
  }
}

const StoreCtx = createContext<{ state: DemoState; dispatch: React.Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore outside StoreProvider");
  return ctx;
}
