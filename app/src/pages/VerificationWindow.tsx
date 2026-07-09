import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, MinusCircle, Clock3, ArrowRight, Quote, Wifi } from "lucide-react";
import { verificationWindows } from "../lib/seed";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ConfidenceMeter, ComplianceNote } from "../components/ui";
import { fetchVerificationWindow, type LiveVerificationWindow } from "../lib/api";

const stateIcon = {
  VERIFIED: { icon: CheckCircle2, cls: "text-mint" },
  PROMISING_SIGNAL: { icon: CheckCircle2, cls: "text-blue-soft" },
  NOT_IMPROVED: { icon: XCircle, cls: "text-rose" },
  INSUFFICIENT_EVIDENCE: { icon: MinusCircle, cls: "text-mist" },
  NEEDS_MANAGER_REVIEW: { icon: Clock3, cls: "text-amber" },
  AWAITING_CALL: { icon: Clock3, cls: "text-mist" },
} as const;

const decisionMeta: Record<string, { tone: "mint" | "amber" | "rose" | "slate"; label: string }> = {
  CONFIRMED: { tone: "mint", label: "Confirmed" },
  TRENDING: { tone: "amber", label: "Trending" },
  NOT_CONFIRMED: { tone: "rose", label: "Not confirmed" },
  INSUFFICIENT: { tone: "slate", label: "Insufficient data" },
};

export default function VerificationWindow() {
  const { id } = useParams();
  const { state } = useStore();
  const seedWin = verificationWindows.find((w) => w.id === id) ?? verificationWindows[0];
  const [liveWin, setLiveWin] = useState<LiveVerificationWindow | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetchVerificationWindow(seedWin.id, ac.signal).then((w) => w && setLiveWin(w));
    return () => ac.abort();
  }, [seedWin.id]);

  const win = liveWin ? { ...seedWin, ...liveWin } : seedWin;
  const sprint = state.sprints.find((s) => s.id === seedWin.sprintId);

  const comparable = win.calls.filter((c) => c.comparable);
  const verified = comparable.filter((c) => c.state === "VERIFIED" || c.state === "PROMISING_SIGNAL").length;
  const evaluated = comparable.filter((c) => c.state !== "AWAITING_CALL").length;
  const stats = liveWin?.stats;
  const dm = stats ? decisionMeta[stats.decision] ?? decisionMeta.INSUFFICIENT : null;
  const asPct = (n: number) => `${Math.round(n * 100)}%`;
  const bandClass = dm?.tone === "mint" ? "bg-gradient-to-r from-mint/50 to-mint"
    : dm?.tone === "rose" ? "bg-gradient-to-r from-rose/50 to-rose"
    : dm?.tone === "amber" ? "bg-gradient-to-r from-amber/50 to-amber" : "bg-white/25";

  return (
    <div>
      <PageHeader
        kicker="Verification Window"
        title="Did the behavior actually change?"
        sub={`Most tools stop at the diagnosis. This window evaluates ${win.producerName}'s next ${win.requiredCallCount} comparable quote presentation calls for one behavior: ${win.behavior.toLowerCase()}.`}
        right={
          <div className="flex items-center gap-2">
            {liveWin ? <Chip tone="mint" dot><Wifi size={11} /> Live</Chip> : <Chip tone="slate">Seeded</Chip>}
            <StatusChip status={sprint?.status === "PENDING_APPROVAL" ? "PENDING_APPROVAL" : win.status === "OPEN" ? "VERIFYING" : win.status} dot />
          </div>
        }
      />

      {sprint?.status === "PENDING_APPROVAL" && (
        <Card className="mb-6 flex items-center justify-between gap-4 border-amber/30 p-4">
          <p className="text-[13px] text-fog">
            The Direct Close Sprint is awaiting manager approval — the window below shows how verification will run once approved.
          </p>
          <Link to="/sprints/spr_direct_close" className="shrink-0 text-[13px] font-medium text-gold-soft hover:text-white">
            Approve sprint →
          </Link>
        </Card>
      )}

      {/* Progress */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <SectionLabel>Success threshold</SectionLabel>
            <div className="mt-1 text-[15px] font-medium text-white">
              {win.successThreshold} of {win.requiredCallCount} comparable calls must show the behavior
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="font-mono text-2xl font-semibold text-mint">{verified}</div>
              <div className="text-[10px] text-mist">verified</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-semibold text-fog">{evaluated}</div>
              <div className="text-[10px] text-mist">evaluated</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-semibold text-mist">{win.requiredCallCount}</div>
              <div className="text-[10px] text-mist">required</div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {Array.from({ length: win.requiredCallCount }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.4 }}
              className={`h-2 flex-1 origin-left rounded-full ${
                i < verified ? "bg-mint" : i < evaluated ? "bg-rose/70" : "bg-white/10"
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-[11px] text-mist">
          On track: {verified} of {win.successThreshold} needed · window extends until {win.requiredCallCount} comparable calls are evaluated.
        </p>
      </Card>

      {/* Statistical read — Wilson interval + anytime-valid decision. This is the
          honest replacement for a bare "N of M": a small sample can't PROVE a rate. */}
      {stats && dm && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mt-6">
          <Card className={`p-5 ${dm.tone === "mint" ? "border-mint/25" : dm.tone === "amber" ? "border-amber/25" : dm.tone === "rose" ? "border-rose/25" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SectionLabel>Statistical read</SectionLabel>
                <Chip tone={dm.tone} dot>{dm.label}</Chip>
              </div>
              <div className="font-mono text-[12px] text-mist">
                {stats.successes}/{stats.n} comparable · point {asPct(stats.wilson.point)}
              </div>
            </div>

            {/* Confidence gauge · one axis 0→100%. The dashed envelope is the
                anytime-valid interval (wide — a small sample rules little out); the
                solid gradient band is the Wilson 95%; the white dot is observed;
                the gold guide is the bar the lower bound must clear. */}
            <div className="relative mx-1 mt-8 mb-8 h-6">
              {/* baseline */}
              <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-white/[0.06]" />
              {/* anytime-valid envelope */}
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.15 }}
                className="absolute top-1/2 h-4 -translate-y-1/2 rounded-full border border-dashed border-white/30 bg-white/[0.03]"
                style={{ left: `${stats.anytime.lo * 100}%`, width: `${(stats.anytime.hi - stats.anytime.lo) * 100}%` }} />
              {/* Wilson 95% band — grows in */}
              <motion.div
                initial={{ width: 0 }} animate={{ width: `${(stats.wilson.hi - stats.wilson.lo) * 100}%` }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full ${bandClass}`}
                style={{ left: `${stats.wilson.lo * 100}%` }} />
              {/* target guide + label */}
              <div className="absolute -top-6 bottom-[-6px] w-px bg-gold/60" style={{ left: `${stats.targetRate * 100}%` }} />
              <div className="absolute -top-7 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold tracking-[0.12em] text-gold-soft" style={{ left: `${stats.targetRate * 100}%` }}>BAR {asPct(stats.targetRate)}</div>
              {/* observed point + value */}
              <motion.div
                initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, delay: 0.9 }}
                className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-card ring-2 ring-ink"
                style={{ left: `${stats.wilson.point * 100}%` }} />
              <div className="absolute -bottom-7 -translate-x-1/2 whitespace-nowrap font-mono text-[10.5px] font-semibold text-white" style={{ left: `${stats.wilson.point * 100}%` }}>{asPct(stats.wilson.point)} observed</div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[10px] text-mist">
              <span className="inline-flex items-center gap-1.5"><span className={`h-2 w-5 rounded-full ${bandClass}`} /> Wilson 95% [{asPct(stats.wilson.lo)}–{asPct(stats.wilson.hi)}]</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full border border-dashed border-white/30" /> anytime-valid [{asPct(stats.anytime.lo)}–{asPct(stats.anytime.hi)}]</span>
            </div>

            <p className="mt-3 text-[12.5px] leading-relaxed text-fog">{stats.rationale}</p>
            <p className="mt-1.5 text-[11px] text-mist">
              The anytime-valid band stays valid however often we check as calls arrive — so watching the window
              call-by-call carries no “peeking” false-positive penalty (Johari et al. 2021).
            </p>
          </Card>
        </motion.div>
      )}

      {/* Call timeline */}
      <div className="mt-6 space-y-3">
        {win.calls.map((c, i) => {
          const S = stateIcon[c.state as keyof typeof stateIcon];
          return (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, x: -14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: Math.min(i * 0.06, 0.3), ease: [0.16, 1, 0.3, 1] }}
            >
              <Card className={`p-5 ${!c.comparable ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <S.icon size={18} className={`shrink-0 ${S.cls}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] font-semibold text-white">{c.callLabel}</span>
                      <span className="text-[11px] text-mist">{c.at}</span>
                      <Chip tone={c.comparable ? "blue" : "slate"}>{c.comparable ? "Comparable" : "Not comparable"}</Chip>
                    </div>
                    <div className="mt-2 flex items-start gap-2">
                      <Quote size={12} className="mt-1 shrink-0 text-gold/70" />
                      <p className="text-[13px] italic leading-relaxed text-fog">{c.evidenceSnippet}</p>
                    </div>
                    {c.managerCorrection && (
                      <div className="mt-2 rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 text-[12px] text-gold-soft">
                        Manager correction · {c.managerCorrection}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusChip status={c.state} />
                    {c.confidence !== null && <ConfidenceMeter value={c.confidence} />}
                    <span className="text-[11px] text-mist">Promise: {c.promiseStatus}</span>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mt-6">
        <Card className="flex flex-wrap items-center justify-between gap-4 border-mint/25 p-5">
          <div>
            <div className="text-[14px] font-semibold text-white">
              {stats ? `${stats.successes} of ${stats.n} comparable calls show the behavior — ${dm?.label.toLowerCase()}` : "3 verified, 1 not improved, 1 comparable call remaining"}
            </div>
            <p className="mt-1 text-[12.5px] text-mist">
              {stats && stats.decision === "TRENDING"
                ? "Strong trend, but the interval hasn't cleared the bar — the window stays open rather than declaring victory early. Business impact is tracked separately in Outcome Review."
                : "Business impact is tracked separately in Outcome Review."}
            </p>
          </div>
          <Link to="/outcomes/out_sarah" className="inline-flex items-center gap-1.5 rounded-lg bg-blue px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-blue-soft">
            Open Outcome Review <ArrowRight size={14} />
          </Link>
        </Card>
      </motion.div>

      <ComplianceNote>
        Verification measures behavior presence on comparable calls only. Manager corrections override AI states and are audited.
        Insufficient-evidence calls extend the window rather than counting against the producer.
      </ComplianceNote>
    </div>
  );
}
