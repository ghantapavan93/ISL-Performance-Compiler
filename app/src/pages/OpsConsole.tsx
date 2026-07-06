import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Copy, Fingerprint, AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, MetricTile, Button, ComplianceNote } from "../components/ui";
import { integrations } from "../lib/seed";
import LiveBackend from "../components/LiveBackend";
import TranscriptLab from "../components/TranscriptLab";

const kindIcon = {
  info: { icon: Info, cls: "text-blue-soft" },
  error: { icon: AlertCircle, cls: "text-rose" },
  warn: { icon: AlertTriangle, cls: "text-amber" },
  success: { icon: CheckCircle2, cls: "text-mint" },
};

export default function OpsConsole() {
  const { state, dispatch } = useStore();
  const [selectedId, setSelectedId] = useState("job_9d41");
  const job = state.jobs.find((j) => j.id === selectedId)!;
  const failed = state.jobs.filter((j) => j.status === "FAILED").length;

  return (
    <div>
      <PageHeader
        kicker="Ops & Reliability Console"
        title="What happens when things break"
        sub="A CallJoyna-style event arrived twice after a timeout. The console shows the failure, the retry, the idempotency match — and lets a human replay it safely without creating a duplicate sprint."
        right={<Chip tone={failed ? "rose" : "mint"} dot>{failed ? `${failed} job needs replay` : "Pipeline healthy"}</Chip>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Events today" value="47" delta="calljoyna.call.analyzed" tone="blue" sub="Webhook ingestion" />
        <MetricTile label="Duplicates parked" value="2" delta="idempotency" tone="mint" sub="Zero duplicate side effects" />
        <MetricTile label="Failed jobs" value={String(failed)} delta={failed ? "replay available" : "all recovered"} tone={failed ? "rose" : "mint"} sub="After 2 automatic retries" />
        <MetricTile label="Sprints created from evt_cj_9d41" value={String(state.sprintCreationCount)} delta="must stay 1" tone="gold" sub="The idempotency proof" />
      </div>

      <div className="mt-6">
        <LiveBackend />
      </div>

      <div className="mt-6">
        <TranscriptLab />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Job list */}
        <div className="space-y-3">
          <SectionLabel>Processing jobs</SectionLabel>
          {state.jobs.map((j) => (
            <button key={j.id} onClick={() => setSelectedId(j.id)} className="w-full text-left">
              <Card hover className={`p-4 ${j.id === selectedId ? "border-blue/40" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-white">{j.eventId}</span>
                  <StatusChip status={j.status} />
                </div>
                <div className="mt-1.5 text-[11px] text-mist">{j.eventType} · {j.receivedAt} · {j.attempts} attempt{j.attempts > 1 ? "s" : ""}</div>
              </Card>
            </button>
          ))}
        </div>

        {/* Job detail */}
        <AnimatePresence mode="wait">
          <motion.div key={job.id + job.status} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[15px] font-semibold text-white">{job.eventId}</span>
                    <StatusChip status={job.status} />
                  </div>
                  <div className="mt-1 text-[12px] text-mist">{job.eventType} · received {job.receivedAt} · attempts: {job.attempts}</div>
                </div>
                <div className="flex gap-2">
                  {job.status === "FAILED" && (
                    <Button variant="gold" onClick={() => dispatch({ type: "REPLAY_JOB", jobId: job.id })}>
                      <span className="inline-flex items-center gap-1.5"><RotateCcw size={13} /> Replay safely</span>
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => dispatch({ type: "SIMULATE_DUPLICATE", jobId: job.id })}>
                    <span className="inline-flex items-center gap-1.5"><Copy size={13} /> Simulate duplicate delivery</span>
                  </Button>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-lg bg-white/[0.03] px-3.5 py-2.5">
                <Fingerprint size={13} className="shrink-0 text-mist" />
                <span className="font-mono text-[11px] text-fog">{job.idempotencyKey}</span>
                <span className="ml-auto text-[10px] text-mist">idempotency key — checked before any side effect</span>
              </div>

              {job.lastError && (
                <div className="mt-3 rounded-lg border border-rose/20 bg-rose/[0.05] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-rose">
                  {job.lastError}
                </div>
              )}

              <SectionLabel className="mt-6">Event timeline</SectionLabel>
              <ol className="relative mt-3 space-y-3.5 border-l border-white/10 pl-5">
                <AnimatePresence initial={false}>
                  {job.timeline.map((t, i) => {
                    const K = kindIcon[t.kind];
                    return (
                      <motion.li
                        key={i + t.label}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: i > 6 ? (i - 7) * 0.25 : 0 }}
                        className="relative"
                      >
                        <span className="absolute -left-[27px] top-0.5 grid size-4 place-items-center rounded-full border border-white/12 bg-ink-3">
                          <K.icon size={10} className={K.cls} />
                        </span>
                        <div className="flex items-baseline gap-3">
                          <span className="shrink-0 font-mono text-[10px] text-mist">{t.at}</span>
                          <span className={`text-[13px] leading-relaxed ${t.kind === "error" ? "text-rose" : t.kind === "success" ? "text-fog" : "text-fog"}`}>
                            {t.label}
                          </span>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>

              {job.status === "REPLAYED" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.2 }}
                  className="mt-5 rounded-xl border border-mint/25 bg-mint/[0.05] p-4"
                >
                  <div className="flex items-center gap-2 text-[13.5px] font-semibold text-mint">
                    <CheckCircle2 size={15} /> Recovered without duplicates
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-fog">
                    The event was reprocessed end-to-end, the idempotency key matched before side effects, and the existing
                    Direct Close Sprint was reused. Sprint count for evt_cj_9d41 remains <span className="font-mono text-mint">1</span>.
                    Human corrections and the audit trail were preserved.
                  </p>
                </motion.div>
              )}
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Integration health */}
      <div className="mt-8">
        <SectionLabel className="mb-3">Integration health</SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {integrations.map((i) => (
            <Card key={i.name} className="p-4">
              <StatusChip status={i.status} dot={i.status === "HEALTHY"} />
              <div className="mt-2 text-[12.5px] font-medium text-white">{i.name}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-mist">{i.note}</div>
              <div className="mt-1.5 font-mono text-[10px] text-mist/70">{i.latency}</div>
            </Card>
          ))}
        </div>
      </div>

      <ComplianceNote>
        A junior demo shows the happy path. This console shows exponential-backoff retries, dead-letter parking,
        idempotent replay, and an append-only audit trail — the reliability contract other agencies onboard onto.
      </ComplianceNote>
    </div>
  );
}
