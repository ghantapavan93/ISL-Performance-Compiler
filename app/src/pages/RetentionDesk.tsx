import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck, HeartPulse, CalendarClock, TrendingUp, Layers,
  ArrowUpRight, CircleDollarSign, Sparkles, CheckCircle2,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LabelList } from "recharts";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ComplianceNote, EmptyState } from "../components/ui";
import { fetchRetentionDesk, logRetentionSaveLive, type LiveRetentionDesk, type LiveRenewal } from "../lib/api";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// CX / Retention Desk — the service persona. Two jobs: keep the book (renewals +
// rate-increase saves) and grow the book (multi-lining / cross-sell). Answers
// "who's about to leave, and where is the untapped premium already sitting in my
// book?" Premium, scannable, one-axis charts.
// ─────────────────────────────────────────────────────────────────────────────

const tooltipStyle = { backgroundColor: "#0e1728", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, fontSize: 12, color: "#eef3fb" };

function KpiTile({ label, value, sub, tone = "text-white" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <Card className="p-4">
      <SectionLabel>{label}</SectionLabel>
      <div className={`mt-1.5 font-mono text-2xl font-semibold ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-mist">{sub}</div>}
    </Card>
  );
}

export default function RetentionDesk() {
  const [d, setD] = useState<LiveRetentionDesk | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => { const ac = new AbortController(); fetchRetentionDesk("agy_cherchenko_demo", ac.signal).then((r) => { setD(r); setLoaded(true); }); };
  useEffect(load, []);

  const save = async (id: string) => { setBusy(id); await logRetentionSaveLive(id, "Save call logged from Retention Desk"); load(); setBusy(null); };

  if (loaded && !d) {
    return <div><PageHeader kicker="CX · Retention Desk" title="Keep the book, grow the book" sub="Live from the backend." /><EmptyState title="Backend offline" sub="The desk reads live renewal data. Start the API (npm run dev in /server)." /></div>;
  }
  if (!d) return <div className="py-24 text-center text-mist">Loading the retention desk…</div>;

  // One-axis chart: premium at risk per unsaved renewal, soonest first. Single hue.
  const riskData = d.saveQueue.map((r) => ({ name: r.clientName.split(" ")[0], premium: r.premium, days: r.renewalInDays }));

  return (
    <div>
      <PageHeader
        kicker="CX · Retention Desk"
        title="Renata's book of business"
        sub="Two jobs on one screen: keep the book from walking at renewal, and grow it by covering the lines a loyal client doesn't have yet."
        right={<Chip tone={d.premiumAtRisk ? "rose" : "mint"} dot><HeartPulse size={11} /> {usdK(d.premiumAtRisk)} at risk</Chip>}
      />

      {/* Hero — the two forces: premium leaving vs premium waiting to be written */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-rose/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-rose/[0.07] via-gold/[0.04] to-mint/[0.05]" />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-5">
            <div>
              <SectionLabel className="text-rose/90!">Premium at risk</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-semibold text-rose">{usdK(d.premiumAtRisk)}</span>
                <Chip tone="rose">{d.highRiskCount} high-risk</Chip>
              </div>
              <div className="mt-1 text-[12px] text-mist">unsaved renewals with a rate increase</div>
            </div>
            <div>
              <SectionLabel>Save rate</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-semibold text-mint">{d.savePct}%</span>
                <span className="text-[13px] text-mist">{d.savedCount}/{d.renewalCount} handled</span>
              </div>
              {/* Save progress bar */}
              <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-white/8">
                <motion.div initial={{ width: 0 }} animate={{ width: `${d.savePct}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="h-full rounded-full bg-mint" />
              </div>
            </div>
            <div>
              <SectionLabel className="text-gold-soft/90!">Cross-sell waiting</SectionLabel>
              <div className="mt-1 font-mono text-4xl font-semibold text-gold">{usdK(d.crossSellPotential)}</div>
              <div className="mt-1 text-[12px] text-mist">{d.crossSellCount} loyal clients, one line short</div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* KPI strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile label="Renewals in window" value={`${d.renewalCount}`} sub="next 30 days" tone="text-blue-soft" />
        <KpiTile label="High-risk unsaved" value={`${d.highRiskCount}`} sub="need a save call" tone="text-rose" />
        <KpiTile label="Saved this cycle" value={`${d.savedCount}`} sub="retention calls logged" tone="text-mint" />
        <KpiTile label="Cross-sell potential" value={usdK(d.crossSellPotential)} sub="untapped in the book" tone="text-gold" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Renewal save queue — soonest first, the actual save work */}
        <Card className="p-5">
          <div className="mb-1 flex items-center gap-2">
            <ShieldCheck size={14} className="text-mint" />
            <SectionLabel>Renewal save queue · soonest first</SectionLabel>
          </div>
          <p className="mb-3 text-[11px] text-mist">Every rate increase is a reason to call before they shop. Log the save once you've re-rated and set the next step.</p>
          <div className="space-y-2.5">
            {d.renewals.map((r: LiveRenewal, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}
                className={`glass flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 ${r.saved ? "border-mint/25" : r.riskLevel === "HIGH" ? "border-rose/25" : ""}`}
              >
                <div className={`grid size-9 shrink-0 place-items-center rounded-xl border ${r.saved ? "border-mint/30 bg-mint/10 text-mint" : "border-white/10 bg-white/[0.04] text-gold-soft"}`}>
                  {r.saved ? <CheckCircle2 size={16} /> : <CalendarClock size={16} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[13.5px] font-semibold text-white">{r.clientName}</span>
                    <span className="text-[11px] text-mist">{r.product}</span>
                    <StatusChip status={r.riskLevel} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-mist">
                    <span>renews in {r.renewalInDays}d</span>
                    <span className={r.changePercent >= 15 ? "text-rose/80" : ""}>· +{r.changePercent}% rate</span>
                    <span>· {usdK(r.premium)} premium</span>
                  </div>
                  {r.note && <div className="mt-1 text-[11px] italic text-mist/80">{r.note}</div>}
                </div>
                {r.saved
                  ? <Chip tone="mint">Saved</Chip>
                  : (
                    <button
                      onClick={() => save(r.id)} disabled={busy === r.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-mint/30 bg-mint/10 px-3 py-1.5 text-[12px] font-semibold text-mint transition-colors hover:bg-mint/18 disabled:opacity-40"
                    >
                      <ShieldCheck size={12} /> Log save
                    </button>
                  )}
              </motion.div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          {/* Premium-at-risk chart — one measure, one hue, soonest-first order */}
          <Card className="p-5">
            <div className="mb-1 flex items-center gap-2">
              <CircleDollarSign size={14} className="text-rose" />
              <SectionLabel>Premium at risk · by renewal</SectionLabel>
            </div>
            <p className="mb-2 text-[11px] text-mist">Unsaved renewals, ordered by how soon they lapse.</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskData} layout="vertical" margin={{ left: 6, right: 40, top: 4, bottom: 4 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={64} tick={{ fill: "#93a4c3", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v: number, _n, p) => [`$${v.toLocaleString()} · renews in ${p.payload.days}d`, "At risk"]} />
                  <Bar dataKey="premium" radius={[0, 4, 4, 0]} barSize={18} fill="#f27d8a">
                    <LabelList dataKey="premium" position="right" fill="#eef3fb" fontSize={11} formatter={(v: number) => usdK(v)} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="flex flex-wrap items-center gap-3 border-mint/20 p-5">
            <TrendingUp size={16} className="text-mint" />
            <p className="text-[12.5px] leading-relaxed text-fog">
              <span className="font-semibold text-white">A saved renewal is cheaper than a new lead.</span> Clear the rose rows before they shop,
              and every save call is also a multi-lining opening.
            </p>
          </Card>
        </div>
      </div>

      {/* Cross-sell / multi-lining radar — grow the book */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Layers size={15} className="text-gold" />
          <SectionLabel>Multi-lining radar · premium already in the book</SectionLabel>
          <Chip tone="gold">{usdK(d.crossSellPotential)} potential</Chip>
          <span className="text-[11px] text-mist">— loyal clients one line short of a full household</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {d.crossSell.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}
              className="glass glass-hover p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-semibold text-white">{c.clientName}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {c.has.map((line) => <Chip key={line} tone="slate">{line}</Chip>)}
                    <span className="inline-flex items-center gap-1 text-mist"><ArrowUpRight size={12} /></span>
                    <Chip tone="gold">+ {c.missing}</Chip>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-lg font-semibold text-gold">{usdK(c.potentialPremium)}</div>
                  <div className="text-[10px] text-mist">potential</div>
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-mist">
                <Sparkles size={11} className="text-gold-soft" /> {c.trigger}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <ComplianceNote>
        Seeded demo data, modeled on ISL's service training (rate-increase saves, multi-lining Auto → Home → Umbrella → Life).
        Cross-sell prompts are review opportunities for a licensed agent — never an automatic policy change.
      </ComplianceNote>
    </div>
  );
}
