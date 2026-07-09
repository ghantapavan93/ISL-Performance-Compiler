import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Pencil, X, MessageSquarePlus, ArrowRight, Clock, Wifi, ShieldCheck, Eye, AlertTriangle } from "lucide-react";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ConfidenceMeter, Button, ComplianceNote } from "../components/ui";
import { fetchDebtEvidence, reviewEvidenceLive, type LiveEvidence } from "../lib/api";

const DEBT_ID = "debt_sarah_close";

// HITL routing tiers (research: >95% auto · 80–95% standard · <80% escalate).
// A finding's tier decides how much human attention it needs — the mechanism
// that makes review scalable. Every tier stays human-overridable.
const TIER = {
  AUTO_ACCEPT: { tone: "mint" as const, label: "Auto-accept", icon: ShieldCheck, order: 2, blurb: "≥95% — no reviewer required" },
  STANDARD_REVIEW: { tone: "blue" as const, label: "Standard review", icon: Eye, order: 1, blurb: "80–95% — standard approval" },
  ESCALATE: { tone: "rose" as const, label: "Escalate", icon: AlertTriangle, order: 0, blurb: "<80% — needs a close look" },
};
function tierOf(confidence: number, reviewTier?: string | null): keyof typeof TIER {
  if (reviewTier && reviewTier in TIER) return reviewTier as keyof typeof TIER;
  return confidence >= 0.95 ? "AUTO_ACCEPT" : confidence >= 0.8 ? "STANDARD_REVIEW" : "ESCALATE";
}

export default function EvidenceBoard() {
  const { state, dispatch } = useStore();
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [live, setLive] = useState<LiveEvidence[] | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const load = () => { const ac = new AbortController(); fetchDebtEvidence(DEBT_ID, ac.signal).then((e) => e && setLive(e)); };
  useEffect(load, []);

  // Unified rows from live API or seed store; decisions route to whichever is active.
  const evidenceRaw = live
    ? live.map((e) => ({ ...e, at: "" }))
    : state.evidence;
  // Escalated findings float to the top — reviewer attention goes where the AI is
  // least sure. Ties keep source order.
  const evidence = [...evidenceRaw].sort(
    (a, b) => TIER[tierOf(a.confidence, (a as LiveEvidence).reviewTier)].order - TIER[tierOf(b.confidence, (b as LiveEvidence).reviewTier)].order,
  );

  const decide = async (id: string, decision: "APPROVED" | "REJECTED" | "EDITED", coachingNote?: string) => {
    if (live) { await reviewEvidenceLive(id, decision, coachingNote); load(); }
    else dispatch({ type: "EVIDENCE_DECISION", id, decision, note: coachingNote });
  };

  // Trigger the transcript highlight sweep as cards enter the viewport.
  useEffect(() => {
    const els = boardRef.current?.querySelectorAll(".sweep-on-view");
    if (!els) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in-view")),
      { threshold: 0.35 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const approved = evidence.filter((e) => e.approvalState === "APPROVED").length;
  const pending = evidence.filter((e) => e.approvalState === "PENDING").length;
  const escalated = evidence.filter((e) => tierOf(e.confidence, (e as LiveEvidence).reviewTier) === "ESCALATE").length;

  return (
    <div>
      <PageHeader
        kicker="Evidence Board · Sarah — weak direct close after cost presentation"
        title="AI finds the pattern. Humans decide if it's real."
        sub="Each finding pairs the transcript span with the expected ISL behavior, the observed behavior, and the missing element — routed by confidence so reviewer attention goes where the AI is least sure."
        right={
          <div className="flex flex-wrap gap-2">
            {live ? <Chip tone="mint" dot><Wifi size={11} /> Live from API</Chip> : <Chip tone="slate">Seeded</Chip>}
            {escalated > 0 && <Chip tone="rose" dot><AlertTriangle size={11} /> {escalated} to escalate</Chip>}
            <Chip tone="mint">{approved} approved</Chip>
            <Chip tone="amber">{pending} pending</Chip>
          </div>
        }
      />

      <Card className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-white/8 p-4">
        <SectionLabel>HITL routing</SectionLabel>
        {(Object.keys(TIER) as (keyof typeof TIER)[]).map((k) => {
          const T = TIER[k];
          return (
            <span key={k} className="inline-flex items-center gap-1.5 text-[11.5px] text-mist">
              <Chip tone={T.tone}><T.icon size={11} /> {T.label}</Chip>
              {T.blurb}
            </span>
          );
        })}
      </Card>

      <div ref={boardRef} className="space-y-4">
        {evidence.map((ev, i) => {
          const T = TIER[tierOf(ev.confidence, (ev as LiveEvidence).reviewTier)];
          return (
          <motion.div
            key={ev.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: Math.min(i * 0.05, 0.2), ease: [0.16, 1, 0.3, 1] }}
          >
            <Card className={`sweep-on-view p-5 ${ev.approvalState === "REJECTED" ? "opacity-50" : T.tone === "rose" ? "border-rose/25" : ""}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-white">{ev.callLabel}</span>
                <span className="flex items-center gap-1 font-mono text-[11px] text-mist"><Clock size={11} /> {ev.timestamp}</span>
                {ev.at && <span className="text-[11px] text-mist">· {ev.at}</span>}
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-[10px] text-mist">{ev.playbookVersion}</span>
                  <Chip tone={T.tone}><T.icon size={11} /> {T.label}</Chip>
                  <StatusChip status={ev.approvalState} />
                </div>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <div>
                  <SectionLabel>Transcript evidence</SectionLabel>
                  <p className="mt-2 text-[15px] leading-relaxed text-white">
                    <span className="transcript-highlight px-1">{ev.transcriptSnippet}</span>
                  </p>
                  <div className="mt-3"><ConfidenceMeter value={ev.confidence} /></div>
                </div>
                <div className="space-y-3 rounded-xl bg-white/[0.03] p-4">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-mint">Expected ISL behavior</div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-fog">{ev.expectedBehavior}</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-rose">Observed</div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-fog">{ev.observedBehavior}</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-amber">Missing element</div>
                    <p className="mt-1 text-[12.5px] text-gold-soft">{ev.missingElement}</p>
                  </div>
                </div>
              </div>

              {ev.coachingNote && (
                <div className="mt-3 rounded-lg border border-blue/20 bg-blue/5 px-3.5 py-2.5 text-[12px] text-blue-soft">
                  Coaching note · {ev.coachingNote}
                </div>
              )}

              {ev.approvalState === "PENDING" && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/6 pt-4">
                  <Button variant="primary" onClick={() => decide(ev.id, "APPROVED")}>
                    <span className="inline-flex items-center gap-1.5"><Check size={13} /> Approve finding</span>
                  </Button>
                  <Button variant="ghost" onClick={() => decide(ev.id, "EDITED", "Reviewer refined the missing element wording.")}>
                    <span className="inline-flex items-center gap-1.5"><Pencil size={13} /> Edit finding</span>
                  </Button>
                  <Button variant="danger" onClick={() => decide(ev.id, "REJECTED")}>
                    <span className="inline-flex items-center gap-1.5"><X size={13} /> Reject</span>
                  </Button>
                  <Button variant="ghost" onClick={() => { setNoteFor(noteFor === ev.id ? null : ev.id); setNote(""); }}>
                    <span className="inline-flex items-center gap-1.5"><MessageSquarePlus size={13} /> Add coaching note</span>
                  </Button>
                </div>
              )}

              {noteFor === ev.id && (
                <div className="mt-3 flex gap-2">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Great rapport — just needs the ask. Pair with role-play Tuesday."
                    className="flex-1 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2 text-[13px] text-white placeholder:text-mist/60 focus:border-blue/50 focus:outline-none"
                  />
                  <Button
                    variant="primary"
                    disabled={!note.trim()}
                    onClick={() => {
                      decide(ev.id, "APPROVED", note.trim());
                      setNoteFor(null);
                    }}
                  >
                    Save + approve
                  </Button>
                </div>
              )}
            </Card>
          </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-6"
      >
        <Card className="flex flex-wrap items-center justify-between gap-4 border-gold/25 p-5">
          <div>
            <div className="text-[14px] font-semibold text-white">Pattern confirmed across {approved > 0 ? approved : 5} of 7 comparable quote calls</div>
            <p className="mt-1 text-[12.5px] text-mist">Next step: turn this execution debt into a manager-approved Direct Close Sprint for Sarah.</p>
          </div>
          <Link
            to="/sprints/spr_direct_close"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-gold-soft"
          >
            Build the sprint <ArrowRight size={14} />
          </Link>
        </Card>
      </motion.div>

      <ComplianceNote>
        Every approve, edit and reject is a first-class, hash-chained audit event (tamper-evident — see the Audit trail).
        Findings are routed by confidence for scalable review; rejected findings are excluded from execution debt but
        preserved. Aligns with NAIC Model #275 §6.C — a written record of the recommendation and its basis, retained per state.
      </ComplianceNote>
    </div>
  );
}
