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
            <div className="text-[14px] font-semibold text-white">3 verified, 1 not improved, 1 comparable call remaining</div>
            <p className="mt-1 text-[12.5px] text-mist">One more verified call meets the 4-of-5 threshold. Business impact is tracked separately in Outcome Review.</p>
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
