import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, TrendingUp, Wifi } from "lucide-react";
import { fetchOutcome, type LiveOutcome } from "../lib/api";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, Legend,
} from "recharts";
import { outcomes } from "../lib/seed";
import { Card, Chip, PageHeader, SectionLabel, ComplianceNote } from "../components/ui";

const tooltipStyle = {
  backgroundColor: "#0e1728",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 10,
  fontSize: 12,
  color: "#eef3fb",
};

export default function OutcomeReview() {
  const { id } = useParams();
  const seedOut = outcomes.find((o) => o.id === id) ?? outcomes[0];
  const [live, setLive] = useState<LiveOutcome | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetchOutcome(seedOut.id, ac.signal).then((o) => o && setLive(o));
    return () => ac.abort();
  }, [seedOut.id]);

  const out = live ? { ...seedOut, ...live } : seedOut;
  const barData = out.metrics.map((m) => ({ name: m.label, Before: m.before, After: m.after }));

  return (
    <div>
      <PageHeader
        kicker="Outcome Review · Direct Close Sprint — Sarah"
        title="Did the business result move?"
        sub={`Behavior verification is not the finish line. This connects the sprint to Daily Stat-style outcomes: ${out.periodBefore} vs ${out.periodAfter}.`}
        right={live ? <Chip tone="mint" dot><Wifi size={11} /> Live from API</Chip> : <Chip tone="slate">Seeded demo data</Chip>}
      />

      {/* Headline metric */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-mint/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-mint/[0.06] to-transparent" />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-4">
            <div>
              <SectionLabel>Close rate</SectionLabel>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-4xl font-semibold text-white">17% → 27%</span>
                <Chip tone="mint"><TrendingUp size={11} /> +10 pts</Chip>
              </div>
            </div>
            <div>
              <SectionLabel className="text-gold-soft/90!">Premium recovered</SectionLabel>
              <div className="mt-1 font-mono text-4xl font-semibold text-gold-soft">≈ $15k<span className="text-[15px] text-mist">/mo</span></div>
            </div>
            <p className="max-w-xs text-[13px] leading-relaxed text-mist">
              Same producer, same lead flow, same products. The changed variable was one behavior —
              and this is what it put back on the board. <span className="text-mist/60">Seeded estimate.</span>
            </p>
          </div>
        </Card>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Before/after bars */}
        <Card className="p-5">
          <SectionLabel>Behavior + promise metrics · before vs after</SectionLabel>
          <div className="mt-3 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 40, right: 16 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: "#93a4c3", fontSize: 11 }} unit="%" />
                <YAxis type="category" dataKey="name" width={130} tick={{ fill: "#c6d2e8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Before" fill="#4a5a78" radius={[0, 4, 4, 0]} barSize={9} />
                <Bar dataKey="After" fill="#e8b44f" radius={[0, 4, 4, 0]} barSize={9} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Weekly trend */}
        <Card className="p-5">
          <SectionLabel>Weekly trend across the sprint</SectionLabel>
          <div className="mt-3 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={out.weekly} margin={{ left: -14, right: 12, top: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: "#93a4c3", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#93a4c3", fontSize: 11 }} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line name="Direct close attempted" dataKey="directClose" stroke="#e8b44f" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line name="Specific next step" dataKey="nextStep" stroke="#5b9dff" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line name="Close rate" dataKey="closeRate" stroke="#3ecf8e" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Metric detail grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {out.metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="px-5 py-4">
              <div className="label-caps">{m.label}</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-[15px] text-mist">{m.before}%</span>
                <ArrowRight size={12} className="text-mist" />
                <span className="font-mono text-xl font-semibold text-white">{m.after}%</span>
                <Chip tone="mint">+{m.after - m.before}</Chip>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="text-[14px] font-semibold text-white">This behavior works. Compile it for every agency.</div>
          <p className="mt-1 text-[12.5px] text-mist">The verified behavior definition ships as a versioned playbook other ISL agencies can activate.</p>
        </div>
        <Link to="/playbooks" className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-gold-soft">
          Open Playbook Compiler <ArrowRight size={14} />
        </Link>
      </Card>

      <ComplianceNote>{out.caveat} Outcomes are read from Daily Stat-style metrics — the compiler doesn't replace stat tracking, it links behavior to it.</ComplianceNote>
    </div>
  );
}
