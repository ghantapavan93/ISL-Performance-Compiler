import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Rocket, Target, CalendarClock, GraduationCap, PlayCircle, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, Avatar, ComplianceNote, EmptyState } from "../components/ui";
import { fetchNewHireRamp, markSopWatchedLive, type LiveNewHireRamp } from "../lib/api";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// New-Hire Ramp cockpit — the persona ISL puts on camera. Answers one question
// a nervous new producer asks every day: "am I on track my first month?" Ties
// three tools together — SOP Video Vault (onboarding), Daily Stat Tracker (the
// premium curve), and the ISL Platform onboarding flow. Premium, scannable.
// ─────────────────────────────────────────────────────────────────────────────

const tooltipStyle = { backgroundColor: "#0e1728", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, fontSize: 12, color: "#eef3fb" };
const catTone: Record<string, "gold" | "blue" | "mint"> = { Sales: "gold", Process: "blue", Growth: "mint" };

export default function NewHireRamp() {
  const [r, setR] = useState<LiveNewHireRamp | null>(null);
  const [loaded, setLoaded] = useState(false);
  const load = () => { const ac = new AbortController(); fetchNewHireRamp("agy_cherchenko_demo", ac.signal).then((d) => { setR(d); setLoaded(true); }); };
  useEffect(load, []);

  const toggle = async (id: string, watched: boolean) => { await markSopWatchedLive(id, watched); load(); };

  if (loaded && !r) {
    return <div><PageHeader kicker="New-Hire Ramp" title="Priya's first month" sub="Live from the backend." /><EmptyState title="Backend offline" sub="The ramp cockpit reads live onboarding data. Start the API (npm run dev in /server)." /></div>;
  }
  if (!r) return <div className="py-24 text-center text-mist">Loading the ramp…</div>;

  const { hire } = r;
  const statusTone = hire.status === "ON_TRACK" ? "mint" : hire.status === "CLOSE" ? "amber" : "rose";
  const goalPct = Math.min(100, Math.round((hire.projectedMonth1 / hire.month1Goal) * 100));

  return (
    <div>
      <PageHeader
        kicker="New-Hire Ramp · onboarding cockpit"
        title={hire.name}
        sub="The first thirty days, on one screen. Where the numbers are, what to watch next, and the one honest answer to “am I on track?”"
        right={<Chip tone={statusTone} dot><Rocket size={11} /> {hire.status.replace("_", " ")}</Chip>}
      />

      {/* Hero — the answer, big and calm */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-mint/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-mint/[0.07] via-gold/[0.04] to-transparent" />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-5">
            <div className="flex items-center gap-4">
              <Avatar initials="PA" i={2} size="size-14" />
              <div>
                <div className="text-[13px] text-mist">{hire.role} · coach {hire.coach}</div>
                <div className="mt-0.5 font-display text-2xl italic text-white">Day {hire.dayOfMonth} of {hire.monthDays}</div>
                <div className="text-[12px] text-mist">{hire.startLabel}</div>
              </div>
            </div>
            <div>
              <SectionLabel className="text-gold-soft/90!">Premium written</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-semibold text-white">{usdK(hire.mtdPremium)}</span>
                <Chip tone="mint">ahead by {usdK(hire.aheadBy)}</Chip>
              </div>
              <div className="mt-1 text-[12px] text-mist">vs {usdK(hire.predictedToDate)} predicted by today</div>
            </div>
            <div>
              <SectionLabel>Projected month one</SectionLabel>
              <div className="mt-1 font-mono text-4xl font-semibold text-mint">{usdK(hire.projectedMonth1)}</div>
              <div className="mt-1 text-[12px] text-mist">goal {usdK(hire.month1Goal)} · pacing {goalPct}%</div>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Ramp chart — actual vs the prediction curve */}
        <Card className="p-5">
          <div className="mb-1 flex items-center gap-2">
            <Target size={14} className="text-gold" />
            <SectionLabel>Premium ramp · actual vs the month-one prediction</SectionLabel>
          </div>
          <p className="mb-2 text-[11px] text-mist">The dashed line is the pace to $40k. Priya's actual is riding just above it.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={r.days} margin={{ left: -8, right: 10, top: 8 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#93a4c3", fontSize: 11 }} tickFormatter={(d) => `D${d}`} />
                <YAxis tick={{ fill: "#93a4c3", fontSize: 10 }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => `Day ${d}`} formatter={(v: number, n) => [v == null ? "—" : `$${v.toLocaleString()}`, n]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line name="Prediction" dataKey="predicted" stroke="#93a4c3" strokeWidth={2} strokeDasharray="5 4" dot={false} />
                <Line name="Actual" dataKey="actual" stroke="#e8b44f" strokeWidth={2.5} dot={{ r: 3, fill: "#e8b44f" }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Milestones */}
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock size={14} className="text-blue-soft" />
            <SectionLabel>30-day milestones</SectionLabel>
          </div>
          <ol className="relative space-y-3 border-l border-white/10 pl-5">
            {r.milestones.map((m) => (
              <li key={m.id} className="relative">
                <span className={`absolute -left-[26px] top-0.5 grid size-4 place-items-center rounded-full border ${m.done ? "border-mint/50 bg-mint/20" : "border-white/15 bg-ink-3"}`}>
                  {m.done ? <CheckCircle2 size={10} className="text-mint" /> : <Circle size={8} className="text-mist" />}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] text-mist">Day {m.day}</span>
                  <span className={`text-[12.5px] ${m.done ? "text-fog" : "text-mist"}`}>{m.label}</span>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* SOP Video Vault — the onboarding curriculum */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <GraduationCap size={15} className="text-gold" />
          <SectionLabel>SOP Video Vault · onboarding curriculum</SectionLabel>
          <Chip tone={r.sopWatched === r.sopTotal ? "mint" : "amber"}>{r.sopWatched} / {r.sopTotal} watched</Chip>
          <span className="text-[11px] text-mist">— the searchable library, assigned by ramp day</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {r.sopVideos.map((v, i) => (
            <motion.button
              key={v.id}
              onClick={() => toggle(v.id, !v.watched)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.2) }}
              className={`glass glass-hover flex items-center gap-3 p-4 text-left ${v.watched ? "border-mint/25" : ""}`}
            >
              <div className={`grid size-9 shrink-0 place-items-center rounded-xl border ${v.watched ? "border-mint/30 bg-mint/10 text-mint" : "border-white/10 bg-white/[0.04] text-gold-soft"}`}>
                {v.watched ? <CheckCircle2 size={16} /> : <PlayCircle size={16} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-white">{v.title}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-mist">
                  <Chip tone={catTone[v.category] ?? "slate"}>{v.category}</Chip>
                  <span>{v.duration}</span>
                  <span>· due by day {v.requiredByDay}</span>
                </div>
              </div>
              <StatusChip status={v.watched ? "COMPLETED" : "PENDING"} />
            </motion.button>
          ))}
        </div>
      </div>

      {/* Encouragement */}
      <Card className="mt-6 flex flex-wrap items-center gap-3 border-mint/20 p-5">
        <Sparkles size={16} className="text-mint" />
        <p className="text-[13.5px] leading-relaxed text-fog">
          <span className="font-semibold text-white">You're ahead of the curve, Priya.</span> Finish the Lead Follow-Up Blueprint,
          keep one quote an hour, and month one is yours. Your coach sees exactly what you see — this is a map, not a scoreboard.
        </p>
      </Card>

      <ComplianceNote>
        Seeded demo data, modeled on ISL's public new-hire ramp culture (daily numbers, a month-one prediction).
        The SOP Video Vault links training; it never replaces the coach.
      </ComplianceNote>
    </div>
  );
}
