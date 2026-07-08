import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Phone, PhoneOutgoing, CalendarCheck, AlarmClock, Flame, Target,
  TrendingUp, ArrowRight, Zap, Timer,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LabelList, Cell } from "recharts";
import { Card, Chip, PageHeader, SectionLabel, ComplianceNote, EmptyState } from "../components/ui";
import { fetchLeadCockpit, logLeadTouchLive, setLeadAppointmentLive, type LiveLeadCockpit, type LiveLead } from "../lib/api";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// SDR Lead Cockpit — the persona ISL calls the "lead machine." One brutal truth:
// a lead dies from a single thing — no follow-up. This cockpit answers "who do I
// call next, who is slipping, and am I on pace?" against the public 15–20
// opportunities/day standard. Premium, scannable, one-axis charts.
// ─────────────────────────────────────────────────────────────────────────────

const tooltipStyle = { backgroundColor: "#0e1728", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, fontSize: 12, color: "#eef3fb" };

// Reserved follow-up states — status color + icon + label, never color alone.
const FOLLOW: Record<string, { tone: "rose" | "amber" | "blue" | "mint"; label: string; icon: typeof AlarmClock }> = {
  OVERDUE: { tone: "rose", label: "Overdue", icon: AlarmClock },
  DUE: { tone: "amber", label: "Due today", icon: Flame },
  SCHEDULED: { tone: "blue", label: "Scheduled", icon: Timer },
  DONE: { tone: "mint", label: "Handed off", icon: CalendarCheck },
};

function KpiTile({ label, value, sub, tone = "text-white" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <Card className="p-4">
      <SectionLabel>{label}</SectionLabel>
      <div className={`mt-1.5 font-mono text-2xl font-semibold ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-mist">{sub}</div>}
    </Card>
  );
}

export default function SDRCockpit() {
  const [d, setD] = useState<LiveLeadCockpit | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => { const ac = new AbortController(); fetchLeadCockpit("agy_cherchenko_demo", ac.signal).then((r) => { setD(r); setLoaded(true); }); };
  useEffect(load, []);

  const touch = async (id: string) => { setBusy(id); await logLeadTouchLive(id); load(); setBusy(null); };
  const book = async (id: string) => { setBusy(id); await setLeadAppointmentLive(id); load(); setBusy(null); };

  if (loaded && !d) {
    return <div><PageHeader kicker="SDR Lead Cockpit" title="The lead machine" sub="Live from the backend." /><EmptyState title="Backend offline" sub="The cockpit reads live lead data. Start the API (npm run dev in /server)." /></div>;
  }
  if (!d) return <div className="py-24 text-center text-mist">Loading the lead queue…</div>;

  const paceTone = d.pace.onPace ? "mint" : "amber";
  const funnelColors = ["#5b9dff", "#5b9dff", "#3ecf8e", "#e8b44f"]; // created/appt/showed = journey, handed = gold win

  return (
    <div>
      <PageHeader
        kicker="SDR Lead Cockpit · the lead machine"
        title="Devon's follow-up board"
        sub="Leads don't die from bad pricing — they die from silence. This is who to call next, who's slipping, and the pace toward 15–20 fresh opportunities a day."
        right={<Chip tone={paceTone} dot><Zap size={11} /> {d.pace.logged}/{d.pace.targetMax} today</Chip>}
      />

      {/* Hero — pace + the overdue alarm, the two things that matter this hour */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <Card className={`relative overflow-hidden p-6 ${d.overdueCount ? "border-rose/30" : "border-mint/25"}`}>
          <div className={`absolute inset-0 bg-gradient-to-r ${d.overdueCount ? "from-rose/[0.08]" : "from-mint/[0.07]"} via-blue/[0.04] to-transparent`} />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-5">
            <div>
              <SectionLabel className="text-gold-soft/90!">Opportunities today</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-semibold text-white">{d.pace.logged}</span>
                <span className="text-[13px] text-mist">/ {d.pace.targetMin}–{d.pace.targetMax} target</span>
              </div>
              {/* Pace bar — progress to the daily standard */}
              <div className="mt-2 h-1.5 w-52 overflow-hidden rounded-full bg-white/8">
                <motion.div initial={{ width: 0 }} animate={{ width: `${d.pace.pct}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full ${d.pace.onPace ? "bg-mint" : "bg-amber"}`} />
              </div>
            </div>
            <div>
              <SectionLabel>Slipping right now</SectionLabel>
              <div className="mt-1 flex items-baseline gap-2">
                <span className={`font-mono text-4xl font-semibold ${d.overdueCount ? "text-rose" : "text-mint"}`}>{d.overdueCount}</span>
                <span className="text-[13px] text-mist">overdue · {d.dueCount} due today</span>
              </div>
              <div className="mt-1 text-[12px] text-rose/80">{usdK(d.atRiskPremium)} in premium going cold</div>
            </div>
            <div>
              <SectionLabel>Pipeline in play</SectionLabel>
              <div className="mt-1 font-mono text-4xl font-semibold text-blue-soft">{usdK(d.pipelinePremium)}</div>
              <div className="mt-1 text-[12px] text-mist">{d.activeCount} active leads working</div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* KPI strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile label="Appointment set rate" value={`${d.setRate}%`} sub="of leads created" tone="text-gold" />
        <KpiTile label="Show rate" value={`${d.showRate}%`} sub="of appointments kept" tone="text-mint" />
        <KpiTile label="At-risk premium" value={usdK(d.atRiskPremium)} sub="overdue follow-ups" tone="text-rose" />
        <KpiTile label="Day pace" value={`${d.pace.pct}%`} sub={`${d.pace.logged} of ${d.pace.targetMax}`} tone={d.pace.onPace ? "text-mint" : "text-amber"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Follow-up queue — overdue first. The actual work, one tap per lead. */}
        <Card className="p-5">
          <div className="mb-1 flex items-center gap-2">
            <PhoneOutgoing size={14} className="text-gold" />
            <SectionLabel>Follow-up queue · overdue first</SectionLabel>
          </div>
          <p className="mb-3 text-[11px] text-mist">Sorted by how late the next touch is. Log a follow-up to reset the cadence, or set the appointment to hand it to a producer.</p>
          <div className="space-y-2.5">
            {d.queue.map((l: LiveLead, i) => {
              const f = FOLLOW[l.followState] ?? FOLLOW.SCHEDULED;
              const Icon = f.icon;
              return (
                <motion.div
                  key={l.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}
                  className={`glass flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 ${l.followState === "OVERDUE" ? "border-rose/25" : ""}`}
                >
                  <div className={`grid size-9 shrink-0 place-items-center rounded-xl border ${l.followState === "OVERDUE" ? "border-rose/30 bg-rose/10 text-rose" : "border-white/10 bg-white/[0.04] text-gold-soft"}`}>
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-white">{l.name}</span>
                      <Chip tone={f.tone}>{f.label}</Chip>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-mist">
                      <span>{l.source}</span>
                      <span>· {usdK(l.potentialPremium)} potential</span>
                      <span>· {l.touchCount} {l.touchCount === 1 ? "touch" : "touches"}</span>
                      <span>· {l.nextTouchIn < 0 ? `${-l.nextTouchIn}d late` : l.nextTouchIn === 0 ? "due now" : `next in ${l.nextTouchIn}d`}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => touch(l.id)} disabled={busy === l.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-fog transition-colors hover:border-white/25 disabled:opacity-40"
                    >
                      <Phone size={12} /> Log follow-up
                    </button>
                    {!l.appointmentSet && (
                      <button
                        onClick={() => book(l.id)} disabled={busy === l.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gold/30 bg-gold/10 px-3 py-1.5 text-[12px] font-semibold text-gold-soft transition-colors hover:bg-gold/18 disabled:opacity-40"
                      >
                        <CalendarCheck size={12} /> Set appt
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </Card>

        {/* Appointment funnel — one measure (count) across ordered stages. */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-1 flex items-center gap-2">
              <Target size={14} className="text-blue-soft" />
              <SectionLabel>Appointment funnel · this week</SectionLabel>
            </div>
            <p className="mb-2 text-[11px] text-mist">Created → set → showed → handed to a producer.</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.funnel} layout="vertical" margin={{ left: 8, right: 34, top: 4, bottom: 4 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="stage" width={104} tick={{ fill: "#93a4c3", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v: number) => [`${v} leads`, "Count"]} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={22}>
                    {d.funnel.map((_, i) => <Cell key={i} fill={funnelColors[i] ?? "#5b9dff"} />)}
                    <LabelList dataKey="count" position="right" fill="#eef3fb" fontSize={12} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="flex flex-wrap items-center gap-3 border-blue/20 p-5">
            <TrendingUp size={16} className="text-blue-soft" />
            <p className="text-[12.5px] leading-relaxed text-fog">
              <span className="font-semibold text-white">Clear the overdue column first.</span> Every day a lead sits without a touch,
              the set rate drops. Two dials on the rose cards buys back {usdK(d.atRiskPremium)} of pipeline.
              <span className="mt-1 flex items-center gap-1 text-mist"><ArrowRight size={11} /> Blueprint: 8 touches over 12 days, then it's aged.</span>
            </p>
          </Card>
        </div>
      </div>

      <ComplianceNote>
        Seeded demo data, modeled on ISL's public lead-machine standard (15–20 opportunities/day, a disciplined follow-up cadence).
        Actions here log activity; they never auto-contact a prospect.
      </ComplianceNote>
    </div>
  );
}
