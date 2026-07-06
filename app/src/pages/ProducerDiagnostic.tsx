import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Phone, FileText, Target, Wifi } from "lucide-react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar as RRadar } from "recharts";
import { producers } from "../lib/seed";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, MetricTile, Avatar, ComplianceNote } from "../components/ui";
import { fetchProducer, type LiveProducer } from "../lib/api";

// The exact six steps of ISL's 6-Step Script To A One Call Close — the diagnostic axes.
const oneCallCloseAxes = [
  { step: "The Hook", score: 86 },
  { step: "Value vs Price", score: 78 },
  { step: "Multi-Lining", score: 71 },
  { step: "Cost Presentation", score: 82 },
  { step: "Asking for Sale", score: 31 },
  { step: "Wrap-Up + Onboarding", score: 55 },
];

export default function ProducerDiagnostic() {
  const { id } = useParams();
  const { state } = useStore();
  const seedProducer = producers.find((p) => p.id === id) ?? producers[0];
  const [live, setLive] = useState<LiveProducer | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    setLive(null);
    fetchProducer(seedProducer.id, ac.signal).then((p) => p && setLive(p));
    return () => ac.abort();
  }, [seedProducer.id]);

  // Overlay live numbers/debt onto the seed producer (which carries photo, initials).
  const producer = live ? { ...seedProducer, callsThisWeek: live.callsThisWeek, quotesThisWeek: live.quotesThisWeek, premiumMTD: live.premiumMTD ?? seedProducer.premiumMTD, closeRate: live.closeRate, expectedCloseRate: live.expectedCloseRate, tenureMonths: live.tenureMonths, headline: live.headline } : seedProducer;
  const liveDebt = live?.executionDebts[0];
  const debt = liveDebt
    ? { id: liveDebt.id, producerId: producer.id, producerName: producer.name, behaviorGap: liveDebt.behaviorGap, pattern: liveDebt.pattern, evidenceCount: liveDebt.evidenceCount, evidenceTotal: liveDebt.evidenceTotal, urgency: liveDebt.urgency, status: liveDebt.status, recommendedSprint: liveDebt.recommendedSprint, recommendedSprintId: liveDebt.recommendedSprintId, detectedAt: "from live API" }
    : state.debts.find((d) => d.producerId === producer.id);
  const sprint = state.sprints.find((s) => s.producerId === producer.id);

  return (
    <div>
      <PageHeader
        kicker="Producer Diagnostic · Execution Debt Radar"
        title={producer.name}
        sub="Execution debt is the gap between what ISL teaches and what producers actually do on real calls. Most systems show what happened — this shows which behavior is causing the result."
        right={
          <div className="flex items-center gap-2">
            {live ? <Chip tone="mint" dot><Wifi size={11} /> Live</Chip> : <Chip tone="slate">Seeded</Chip>}
            {producers.map((p) => (
              <Link key={p.id} to={`/producers/${p.id}`}>
                <Chip tone={p.id === producer.id ? "gold" : "slate"}>{p.name}</Chip>
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Calls this week" value={String(producer.callsThisWeek)} delta={producer.activityPace.replace("_", " ")} tone="mint" sub="CallJoyna feed · 3 Daily Fundamentals intact" />
        <MetricTile label="Quotes this week" value={String(producer.quotesThisWeek)} delta="on pace" tone="mint" sub="Daily Stat Tracker sync" />
        <MetricTile
          label="Premium this month"
          value={producer.premiumMTD ? `$${(producer.premiumMTD / 1000).toFixed(1)}k` : "—"}
          delta={producer.premiumMTD ? "team avg $60k" : undefined}
          tone={producer.premiumMTD && producer.premiumMTD < 60000 ? "amber" : "mint"}
          sub="The gap between activity and premium is one behavior"
        />
        <MetricTile label="Close rate" value={`${producer.closeRate}%`} delta={`expected ${producer.expectedCloseRate}%`} tone={producer.closeRate < producer.expectedCloseRate ? "rose" : "mint"} sub={`${producer.tenureMonths} mo tenure · below ISL benchmark`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        {/* One Call Close radar */}
        <Card className="p-5">
          <SectionLabel>One Call Close behavior scores · last 7 comparable calls</SectionLabel>
          <div className="mt-2 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={oneCallCloseAxes} outerRadius="72%">
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="step" tick={{ fill: "#93a4c3", fontSize: 11 }} />
                <RRadar dataKey="score" stroke="#e8b44f" fill="#e8b44f" fillOpacity={0.22} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="px-1 text-[12px] leading-relaxed text-mist">
            Five of six steps are healthy. <span className="text-gold-soft">Asking for Sale scores 31</span> — the price
            presentation lands, then the call drifts into a vague follow-up instead of an ask.
          </p>
        </Card>

        {/* Debt finding */}
        <div className="space-y-4">
          {debt ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <Card className="border-rose/25 p-5">
                <div className="flex items-center gap-3">
                  <Avatar initials={producer.initials} src={producer.photo} />
                  <div>
                    <div className="text-[15px] font-semibold text-white">{debt.behaviorGap}</div>
                    <div className="text-[11px] text-mist">Detected {debt.detectedAt} · playbook v2.1</div>
                  </div>
                  <div className="ml-auto flex flex-col items-end gap-1.5">
                    <StatusChip status={debt.urgency} />
                    <StatusChip status={debt.status} />
                  </div>
                </div>
                <p className="mt-4 text-[13.5px] leading-relaxed text-fog">{debt.pattern}</p>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-white/[0.03] p-3 text-center">
                    <div className="font-mono text-xl font-semibold text-gold-soft">{debt.evidenceCount}/{debt.evidenceTotal}</div>
                    <div className="mt-0.5 text-[10px] text-mist">comparable calls show the gap</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 font-mono text-xl font-semibold text-fog"><Phone size={14} /> {producer.callsThisWeek}</div>
                    <div className="mt-0.5 text-[10px] text-mist">active call volume — effort is not the issue</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 font-mono text-xl font-semibold text-rose"><Target size={14} /> −9pts</div>
                    <div className="mt-0.5 text-[10px] text-mist">close rate vs expected</div>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/evidence/${debt.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-gold-soft"
                  >
                    <FileText size={14} /> Review evidence (5 spans)
                  </Link>
                  <Link
                    to={`/sprints/${debt.recommendedSprintId}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-soft hover:text-white"
                  >
                    Recommended: {debt.recommendedSprint} <ArrowRight size={14} />
                  </Link>
                </div>
              </Card>
            </motion.div>
          ) : (
            <Card className="p-5 text-[13px] text-mist">No open execution debt for this producer.</Card>
          )}

          {sprint && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <SectionLabel>Assigned sprint</SectionLabel>
                <StatusChip status={sprint.status} />
              </div>
              <div className="mt-2 text-[14px] font-medium text-white">{sprint.name}</div>
              <p className="mt-1 text-[12px] leading-relaxed text-mist">{sprint.successThreshold}</p>
              <Link to={`/verification/${sprint.verificationWindowId}`} className="mt-3 inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white">
                Open verification window <ArrowRight size={12} />
              </Link>
            </Card>
          )}

          <Card className="p-5">
            <SectionLabel>Coaching rhythm fit</SectionLabel>
            <p className="mt-2 text-[12.5px] leading-relaxed text-mist">
              Sarah's <span className="text-fog">3 Daily Fundamentals</span> are intact — the activity engine is not the problem,
              which is exactly why this gap costs premium. The finding is packaged for the agency's existing rituals:
              reviewable in the <span className="text-fog">Morning Huddle</span>, practiced in{" "}
              <span className="text-fog">Daily Role-Play</span>, and a natural candidate for Wednesday's{" "}
              <span className="text-fog">Perfect Practice Coaching Call</span>. The compiler doesn't replace coaching; it makes it measurable.
            </p>
          </Card>
        </div>
      </div>

      <ComplianceNote>
        Behavior scores are AI-evaluated against versioned ISL playbook definitions with human review.
        Diagnostics inform coaching — they never discipline anyone automatically.
      </ComplianceNote>
    </div>
  );
}
