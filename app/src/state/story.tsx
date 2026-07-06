/* eslint-disable react-refresh/only-export-components */
// ─────────────────────────────────────────────────────────────────────────────
// Story Mode — the five-minute cinematic tour.
// The product is not a dashboard collage; it's one narrative told across
// screens. Each act navigates to a module and narrates what it means.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState, type ReactNode } from "react";

export interface StoryStep {
  act: string;
  title: string;
  route: string;
  narrative: string;
  direction?: string; // optional stage direction — what to try on this screen
}

export const STORY: StoryStep[] = [
  {
    act: "Act I",
    title: "The signal",
    route: "/command-center",
    narrative:
      "1:30 PM at Cherchenko Demo Agency. The Command Center isn't asking Natalie for reports — it's pointing. Sarah's activity is strong, but something in her calls is leaking premium.",
    direction: "Notice: nothing here is a chart for its own sake. Every card is a decision.",
  },
  {
    act: "Act II",
    title: "Elizabeth must never start over",
    route: "/clients/cli_elizabeth",
    narrative:
      "Elizabeth wants a Home + Auto bundle. She's told her story to two agencies already and she is done repeating it. The Capsule carries her context — so the next person picks up the thread, not the beginning.",
    direction: "Read the gold handoff warning. That one line protects the client experience.",
  },
  {
    act: "Act III",
    title: "The 4 o'clock promise",
    route: "/promises",
    narrative:
      "On this morning's call, Sarah said: “I'll have that final bundle comparison over to you by 4 o'clock, I promise.” That sentence is now a ledger entry — with the source quote, an owner, a deadline, and a clock.",
    direction: "Expand the gold promise to see the transcript quote and extraction confidence.",
  },
  {
    act: "Act IV",
    title: "The pattern behind the number",
    route: "/producers/prd_sarah",
    narrative:
      "Sarah's close rate is 17% against an expected 26%. Effort isn't the problem — 61 calls this week. The radar shows exactly which One Call Close step is failing: Asking for the Sale.",
    direction: "Five of six behaviors are healthy. One is not. That's execution debt.",
  },
  {
    act: "Act V",
    title: "Proof, not vibes",
    route: "/evidence/debt_sarah_close",
    narrative:
      "No one gets coached on a hunch. Five transcript spans, each pairing what ISL teaches with what actually happened — “I'll send that over and you can take a look.” AI found it. A human decides if it's real.",
    direction: "Approve a finding — then watch the audit trail count in the sidebar tick up.",
  },
  {
    act: "Act VI",
    title: "The sprint",
    route: "/sprints/spr_direct_close",
    narrative:
      "Execution debt becomes a plan: two ISL masterclass lessons, one SOP, a daily role-play prompt, and a verification rule — 4 of the next 5 comparable calls. Nothing launches without Natalie's approval.",
    direction: "Approve the Direct Close Sprint. That click is a recorded human decision.",
  },
  {
    act: "Act VII",
    title: "The next five calls",
    route: "/verification/vw_sarah_close",
    narrative:
      "Most tools stop at the diagnosis. This is where the loop closes: Sarah's next five comparable quote calls, each verified against the behavior — with manager corrections when the AI gets it wrong.",
    direction: "One call wasn't comparable. It extends the window instead of counting against her.",
  },
  {
    act: "Act VIII",
    title: "The number moves",
    route: "/outcomes/out_sarah",
    narrative:
      "Same producer, same leads, same products. One behavior changed — and close rate moved 17% to 27%. Labeled honestly: seeded demo data, associated movement, not automatic causation.",
  },
  {
    act: "Act IX",
    title: "Compile the behavior",
    route: "/playbooks",
    narrative:
      "The behavior that worked isn't a memory — it's software. “Direct Close After Cost Presentation v2.1”: expected behavior, failure phrases, success phrases, verification rule. Versioned like code, deployed to twelve agencies.",
  },
  {
    act: "Act X",
    title: "Every agency",
    route: "/rollout",
    narrative:
      "The Bootcamp thesis is owner independence through systems. Rollout Control is how another ISL agency activates this one: products, roles, playbook package, feature flags, pilot — tenant by tenant.",
  },
  {
    act: "Act XI",
    title: "When things break",
    route: "/ops",
    narrative:
      "A CallJoyna-style event arrived twice after a timeout and the worker failed. The idempotency key already parked the duplicate. One click replays it safely — and the sprint count stays exactly one.",
    direction: "Press “Replay safely.” Watch the timeline recover without a duplicate sprint.",
  },
  {
    act: "Finale",
    title: "The loop is closed",
    route: "/command-center",
    narrative:
      "CallJoyna captured the conversation. ISL taught the behavior. Daily Stats showed the result. The Performance Compiler carried the context, kept the promise, verified the change — and shipped the behavior to every agency.",
  },
];

interface StoryCtx {
  index: number | null;
  step: StoryStep | null;
  start: () => void;
  next: () => void;
  prev: () => void;
  exit: () => void;
}

const Ctx = createContext<StoryCtx | null>(null);

export function StoryProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState<number | null>(null);
  const value: StoryCtx = {
    index,
    step: index === null ? null : STORY[index],
    start: () => setIndex(0),
    next: () => setIndex((i) => (i === null ? 0 : Math.min(i + 1, STORY.length - 1))),
    prev: () => setIndex((i) => (i === null ? 0 : Math.max(i - 1, 0))),
    exit: () => setIndex(null),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStory() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStory outside StoryProvider");
  return ctx;
}
