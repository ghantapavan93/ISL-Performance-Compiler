import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Wifi, Phone, Target, Flame, PlusCircle, TrendingUp } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, Avatar, Button, ComplianceNote, EmptyState } from "../components/ui";
import { fetchStatTracker, logDailyStatLive, type LiveStatTracker } from "../lib/api";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// Daily Stat Tracker — one of ISL's four tools, built for real. The sales-floor
// production board: every producer's week (dials → quotes → sold → premium),
// graded against the $40k floor / $60k avg benchmark, with live stat logging.
// Read in the Morning Huddle, updated at the Mid-Day Recap.
// ─────────────────────────────────────────────────────────────────────────────

const photoByProducer: Record<string, string> = {
  prd_sarah: "/img/people/sarah.jpg", prd_marcus: "/img/people/marcus.jpg", prd_elena: "/img/people/elena.jpg",
};
const tooltipStyle = { backgroundColor: "#0e1728", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, fontSize: 12, color: "#eef3fb" };

export default function DailyStatTracker() {
  const [st, setSt] = useState<LiveStatTracker | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [logging, setLogging] = useState(false);
  const [form, setForm] = useState({ producerId: "prd_sarah", date: "Fri", dials: 60, quotes: 4, sold: 1, premium: 2500 });

  const load = () => { const ac = new AbortController(); fetchStatTracker("agy_cherchenko_demo", ac.signal).then((s) => { setSt(s); setLoaded(true); }); };
  useEffect(load, []);

  const submit = async () => {
    setLogging(true);
    await logDailyStatLive(form);
    load();
    setLogging(false);
  };

  if (loaded && !st) {
    return (
      <div>
        <PageHeader kicker="Daily Stat Tracker" title="The sales floor, by the numbers" sub="Production tracking across the team — live from the backend." />
        <EmptyState title="Backend offline" sub="The Daily Stat Tracker reads live production data. Start the API (npm run dev in /server) to see the board." />
      </div>
    );
  }
  if (!st) return <div className="py-24 text-center text-mist">Loading the floor…</div>;

  return (
    <div>
      <PageHeader
        kicker="Daily Stat Tracker"
        title="The sales floor, by the numbers"
        sub="Every producer's week — dials to premium — graded against the $40k floor and $60k average. Read in the Morning Huddle, updated at the Mid-Day Recap."
        right={<Chip tone="mint" dot><Wifi size={11} /> Live from API</Chip>}
      />

      {/* Team roll-up */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-gold/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-gold/[0.06] to-transparent" />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-4">
            <div>
              <SectionLabel className="text-gold-soft/90!">Projected monthly premium</SectionLabel>
              <div className="mt-1 font-mono text-4xl font-semibold text-white">{usdK(st.team.projectedMtd)}</div>
              <div className="mt-0.5 text-[11px] text-mist">{usdK(st.team.weekPremium)} this week × 4 · {st.team.sellingProducers} producers selling</div>
            </div>
            <Stat icon={Target} label="Team close rate" value={`${st.team.closeRate}%`} sub={`${st.team.sold} sold / ${st.team.quotes} quotes`} />
            <Stat icon={Phone} label="Dials this week" value={String(st.team.dials)} sub="activity is the engine" />
            <Stat icon={Flame} label="Referral + review asks" value={String(st.team.referralAsks + st.team.reviewAsks)} sub="the growth compounders" />
          </div>
        </Card>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Producer board */}
        <div className="space-y-3">
          <SectionLabel>Producer board · week to date</SectionLabel>
          {st.producers.map((p, i) => (
            <motion.div key={p.producerId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <Avatar initials={p.producerName.slice(0, 2).toUpperCase()} i={i} src={photoByProducer[p.producerId]} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-white">{p.producerName}</span>
                      <StatusChip status={p.status} />
                    </div>
                    <div className="text-[11px] text-mist">{p.dials} dials · {p.quotes} quotes · {p.sold} sold · {p.closeRate}% close</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-semibold text-white">{p.projectedMtd > 0 ? usdK(p.projectedMtd) : "—"}</div>
                    <div className="text-[10px] text-mist">projected / mo</div>
                  </div>
                </div>
                {/* Pace bar vs $40k floor and $60k avg */}
                {p.role === "PRODUCER" && (
                  <div className="mt-3">
                    <div className="relative h-2.5 overflow-hidden rounded-full bg-white/8">
                      <motion.div
                        className={`h-full rounded-full ${p.status === "AHEAD" ? "bg-mint" : p.status === "ON_TRACK" ? "bg-blue" : "bg-rose"}`}
                        initial={{ width: 0 }} animate={{ width: `${p.avgPct}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                      />
                      {/* $40k floor marker at 66.7% of the $60k scale */}
                      <div className="absolute inset-y-0" style={{ left: "66.7%" }}><div className="h-full w-px bg-white/40" /></div>
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-[9px] text-mist">
                      <span>$0</span><span>$40k floor</span><span>$60k avg</span>
                    </div>
                  </div>
                )}
                {p.role !== "PRODUCER" && (
                  <div className="mt-2 text-[11px] text-mist">Onboarding — tracked on activity: {p.referralAsks} referral asks · {p.reviewAsks} review asks · {p.talkTimeMin} min talk time</div>
                )}
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Right rail: trend + log form */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <TrendingUp size={14} className="text-mint" />
              <SectionLabel>Team premium · this week</SectionLabel>
            </div>
            <div className="mt-3 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={st.days} margin={{ left: -18, right: 6, top: 6 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#93a4c3", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#93a4c3", fontSize: 10 }} tickFormatter={(v) => `$${v / 1000}k`} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v: number) => [`$${v.toLocaleString()}`, "premium"]} />
                  <Bar dataKey="premium" fill="#e8b44f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Live stat logging */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <PlusCircle size={14} className="text-gold" />
              <SectionLabel>Log today's stats</SectionLabel>
            </div>
            <p className="mt-1.5 text-[11px] text-mist">Writes straight to the backend — the board updates live.</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <label className="col-span-2 text-[11px] text-mist">Producer
                <select value={form.producerId} onChange={(e) => setForm({ ...form, producerId: e.target.value })} className="mt-1 w-full rounded-lg border border-white/12 bg-ink/60 px-2.5 py-1.5 text-[12px] text-white focus:border-blue/50 focus:outline-none">
                  {st.producers.map((p) => <option key={p.producerId} value={p.producerId}>{p.producerName}</option>)}
                </select>
              </label>
              {(["date", "dials", "quotes", "sold", "premium"] as const).map((f) => (
                <label key={f} className="text-[11px] capitalize text-mist">{f}
                  <input
                    value={String(form[f])}
                    onChange={(e) => setForm({ ...form, [f]: f === "date" ? e.target.value : Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-white/12 bg-ink/60 px-2.5 py-1.5 text-[12px] text-white focus:border-blue/50 focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <Button variant="gold" className="mt-3 w-full" disabled={logging} onClick={submit}>{logging ? "Logging…" : "Log to the board"}</Button>
          </Card>
        </div>
      </div>

      <ComplianceNote>
        Seeded demo data grounded in ISL's public benchmarks — producers writing a $40k floor and ~$60k average per month.
        The Daily Stat Tracker is the outcome ledger the compiler reconciles behavior against; it never replaces it.
      </ComplianceNote>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: React.ComponentType<{ size?: number; className?: string }>; label: string; value: string; sub: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5"><Icon size={12} className="text-mist" /><SectionLabel>{label}</SectionLabel></div>
      <div className="mt-1 font-mono text-2xl font-semibold text-white">{value}</div>
      <div className="text-[10px] text-mist">{sub}</div>
    </div>
  );
}
