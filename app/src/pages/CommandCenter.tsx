import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, AlertTriangle, Radar, UserRound, Handshake, Activity, Wifi } from "lucide-react";
import { useStore } from "../state/store";
import { clients, producers, executionDebts } from "../lib/seed";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, Avatar, ComplianceNote } from "../components/ui";
import { LiveLoopPipeline, SignalFeed, RingStat, Tilt3D } from "../components/cinematic";
import { fetchCommandCenter, type LiveCommandCenter } from "../lib/api";
import { usdK } from "../lib/format";

const photoByProducerId: Record<string, string> = {
  prd_sarah: "/img/people/sarah.jpg", prd_marcus: "/img/people/marcus.jpg", prd_elena: "/img/people/elena.jpg",
};
// Premium leaking per producer (keyed so it works in both live + seed mode).
const premiumByProducer: Record<string, number> = Object.fromEntries(executionDebts.map((d) => [d.producerId, d.premiumAtRisk]));

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } },
};

export default function CommandCenter() {
  const { state } = useStore();
  const [live, setLive] = useState<LiveCommandCenter | null>(null);

  // Pull the aggregate from the real API when the backend is up; fall back to
  // the seeded store when offline. Same screen, either source.
  useEffect(() => {
    const ac = new AbortController();
    fetchCommandCenter("agy_cherchenko_demo", ac.signal).then((cc) => cc && setLive(cc));
    return () => ac.abort();
  }, []);

  // Unified view model — API when live, seed otherwise.
  const debtCards = live
    ? live.executionDebtCards.map((d) => ({ id: d.recommendedSprintId, producerId: d.producerId, producerName: d.producerName, headline: producers.find((p) => p.id === d.producerId)?.headline ?? d.behaviorGap, pattern: d.pattern, evidenceCount: d.evidenceCount, evidenceTotal: d.evidenceTotal, urgency: d.urgency, status: d.status, recommendedSprint: d.recommendedSprint, photo: photoByProducerId[d.producerId] }))
    : state.debts.map((d) => { const p = producers.find((x) => x.id === d.producerId)!; return { id: d.id, producerId: d.producerId, producerName: d.producerName, headline: p.headline, pattern: d.pattern, evidenceCount: d.evidenceCount, evidenceTotal: d.evidenceTotal, urgency: d.urgency, status: d.status, recommendedSprint: d.recommendedSprint, photo: p.photo }; });

  const overdue = live
    ? live.overduePromises.map((p) => ({ id: p.promiseId, text: p.promise, clientName: p.clientName, ownerName: p.owner, status: p.status, dueLabel: p.dueAt }))
    : state.promises.filter((p) => p.status === "OVERDUE" || p.status === "DUE_SOON").map((p) => ({ id: p.id, text: p.text, clientName: p.clientName, ownerName: p.ownerName, status: p.status, dueLabel: p.dueLabel }));

  const risks = live
    ? live.continuityRisks.map((c) => ({ id: c.clientId, name: c.clientName, riskReason: c.riskReason, nextBestAction: c.nextBestAction }))
    : clients.filter((c) => c.continuityRisk).map((c) => ({ id: c.id, name: c.name, riskReason: c.riskReason ?? "", nextBestAction: c.nextBestAction }));

  const failedCount = live ? live.failedJobCount : state.jobs.filter((j) => j.status === "FAILED").length;
  const debtCount = live ? live.detectedDebtCount : state.debts.filter((d) => d.status === "DETECTED").length;
  const totalPremiumAtRisk = debtCards.reduce((sum, d) => sum + (premiumByProducer[d.producerId] ?? 0), 0);

  return (
    <div>
      <PageHeader
        kicker={`Good afternoon, ${state.viewer.name}`}
        title="Where is execution breaking today?"
        sub="Not more data — decisions. Each card links to the evidence behind it and the action that resolves it."
        right={live
          ? <Chip tone="mint" dot><Wifi size={11} /> Live from API · :4000</Chip>
          : <Chip tone="slate">Seeded (backend offline)</Chip>}
      />

      {/* Live loop hero — the execution loop running in real time */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
        <LiveLoopPipeline />
      </motion.div>

      {/* Ring metrics */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div variants={rise}><RingStat value={debtCount} max={5} tone="rose" valueText={String(debtCount)} label="Execution debt" sub="behavior gaps · 1 high urgency" /></motion.div>
        <motion.div variants={rise}><RingStat value={overdue.length} max={5} tone="amber" valueText={String(overdue.length)} label="Promises at risk" sub="overdue or due today · 1 at 4:00 PM" /></motion.div>
        <motion.div variants={rise}><RingStat value={risks.length} max={3} tone="blue" valueText={String(risks.length)} label="Continuity risks" sub="must not restart discovery" /></motion.div>
        <motion.div variants={rise}><RingStat value={failedCount} max={3} tone={failedCount ? "rose" : "mint"} valueText={failedCount ? String(failedCount) : "OK"} label="Event pipeline" sub={failedCount ? "failed · replay ready" : "healthy ingestion"} /></motion.div>
      </motion.div>

      {/* Premium at risk — the money case, the way an owner feels it */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-4">
        <Card className="relative overflow-hidden border-gold/25 p-5">
          <div className="absolute inset-0 bg-gradient-to-r from-gold/[0.07] to-transparent" />
          <div className="relative flex flex-wrap items-center gap-x-8 gap-y-3">
            <div>
              <SectionLabel className="text-gold-soft/90!">Premium at risk this month</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-semibold text-white">{usdK(totalPremiumAtRisk)}</span>
                <span className="text-[13px] text-mist">/ month</span>
              </div>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-mist">
              Estimated monthly premium leaking from the behavior gaps below — not activity, not effort.
              Close these behaviors and this is roughly what returns to the board. <span className="text-mist/60">Seeded estimate.</span>
            </p>
          </div>
        </Card>
      </motion.div>

      {/* Execution debt */}
      <div className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <Radar size={15} className="text-gold" />
          <SectionLabel>Execution Debt Radar</SectionLabel>
          <span className="text-[11px] text-mist">— the gap between what ISL teaches and what producers do on real calls</span>
        </div>
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 lg:grid-cols-3">
          {debtCards.map((d, i) => {
            return (
              <motion.div key={d.producerId} variants={rise}>
                <Tilt3D className="h-full">
                  <Card hover className="flex h-full flex-col p-5">
                    <div className="flex items-center gap-3">
                      <Avatar initials={d.producerName.slice(0, 2).toUpperCase()} i={i} src={d.photo} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">{d.producerName}</div>
                        <div className="truncate text-[11px] text-mist">{d.headline}</div>
                      </div>
                      <div className="ml-auto"><StatusChip status={d.urgency} /></div>
                    </div>
                    <p className="mt-4 text-[13px] leading-relaxed text-fog">{d.pattern}</p>
                    {premiumByProducer[d.producerId] != null && (
                      <div className="mt-3 flex items-center gap-2">
                        <Chip tone="gold">{usdK(premiumByProducer[d.producerId])}/mo at risk</Chip>
                      </div>
                    )}
                    {/* Evidence coverage meter */}
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center gap-2 text-[12px] text-mist">
                        <span className="font-mono text-gold-soft">{d.evidenceCount} of {d.evidenceTotal}</span>
                        comparable calls show the gap
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: d.evidenceTotal }).map((_, k) => (
                          <div key={k} className={`h-1.5 flex-1 rounded-full ${k < d.evidenceCount ? "bg-gold/80" : "bg-white/10"}`} />
                        ))}
                      </div>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-5">
                      <StatusChip status={d.status} />
                      <Link
                        to={`/producers/${d.producerId}`}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-soft hover:text-white"
                      >
                        {d.recommendedSprint} <ArrowRight size={13} />
                      </Link>
                    </div>
                  </Card>
                </Tilt3D>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Live signal feed — the ingestion stream, running */}
      <div className="mt-10">
        <SignalFeed />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Promises */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <Handshake size={15} className="text-amber" />
            <SectionLabel>Promises at risk</SectionLabel>
          </div>
          <Card className="divide-y divide-white/6">
            {overdue.map((p) => (
              <Link key={p.id} to="/promises" className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03]">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-white">{p.text}</div>
                  <div className="mt-1 text-[12px] text-mist">{p.clientName} · owner {p.ownerName}</div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <StatusChip status={p.status} />
                  <span className="text-[11px] text-mist">{p.dueLabel}</span>
                </div>
              </Link>
            ))}
          </Card>
        </div>

        {/* Continuity risks */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <UserRound size={15} className="text-blue" />
            <SectionLabel>Continuity risks</SectionLabel>
          </div>
          <Card className="divide-y divide-white/6">
            {risks.map((c) => (
              <Link key={c.id} to={`/clients/${c.id}`} className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03]">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-white">{c.name}</div>
                  <div className="mt-1 text-[12px] leading-relaxed text-mist">{c.riskReason}</div>
                  <div className="mt-2 text-[12px] text-blue-soft">Next best action: {c.nextBestAction}</div>
                </div>
                <ArrowRight size={14} className="mt-1 shrink-0 text-mist" />
              </Link>
            ))}
          </Card>

          {/* Ops */}
          {failedCount > 0 && (
            <Link to="/ops" className="mt-4 block">
              <Card hover className="flex items-center gap-3 border-rose/20 px-5 py-4">
                <Activity size={16} className="text-rose" />
                <div className="flex-1">
                  <div className="text-[13px] font-medium text-white">1 call event failed and needs replay</div>
                  <div className="text-[12px] text-mist">calljoyna.call.analyzed · duplicate parked by idempotency key</div>
                </div>
                <Chip tone="rose">Replay ready</Chip>
              </Card>
            </Link>
          )}
        </div>
      </div>

      <ComplianceNote>
        Command Center surfaces <span className="text-fog">suggested review opportunities for licensed agents</span>.
        It never sends client communication automatically and never issues binding insurance advice. Seeded demo data.
      </ComplianceNote>
    </div>
  );
}
