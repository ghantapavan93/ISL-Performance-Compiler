import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Sunrise, Megaphone, Handshake, ShieldCheck, PartyPopper, ArrowRight, Clock } from "lucide-react";
import { producers, executionDebts, promises as seedPromises, verificationWindows } from "../lib/seed";
import { Card, Chip, PageHeader, SectionLabel, Avatar, ComplianceNote } from "../components/ui";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// Monday Huddle Brief — fits ISL's actual rhythm (Morning Huddle, Daily
// Role-Play, Mid-Day Recap). A 60-second read-out a team lead uses to RUN the
// huddle, not another dashboard to browse. This answers "where does a manager
// actually use this, and does it make coaching better or just add a screen?"
// ─────────────────────────────────────────────────────────────────────────────

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const rise = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } } };

export default function HuddleBrief() {
  const topDebt = executionDebts[0];
  const topProducer = producers.find((p) => p.id === topDebt.producerId)!;
  const dueToday = seedPromises.filter((p) => p.status === "DUE_SOON" || p.status === "OVERDUE");
  const verifyToday = verificationWindows[0].calls.filter((c) => c.comparable && c.at.includes("Today"));
  const totalAtRisk = executionDebts.reduce((s, d) => s + d.premiumAtRisk, 0);

  return (
    <div>
      <PageHeader
        kicker="Morning Huddle Brief · Today"
        title="Run today's huddle in 60 seconds."
        sub="Not another dashboard — a read-out. Everything the team lead needs to open the Morning Huddle: who to coach, what's promised, what to verify, and a win to celebrate. Built for the ritual you already run."
        right={<Chip tone="gold"><Sunrise size={11} /> 8:30 AM huddle</Chip>}
      />

      {/* The one-line read */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-gold/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-gold/[0.07] to-transparent" />
          <p className="relative font-display text-2xl leading-snug tracking-tight text-white sm:text-[28px]">
            “Team — one focus today: <span className="text-gold-soft">ask for the sale after the price</span>.
            {" "}{usdK(totalAtRisk)}/mo is sitting in that habit. Let's go get it.”
          </p>
        </Card>
      </motion.div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="mt-6 grid gap-5 lg:grid-cols-2">
        {/* Coach today */}
        <motion.div variants={rise}>
          <Card className="h-full p-5">
            <div className="mb-3 flex items-center gap-2">
              <Megaphone size={15} className="text-gold" />
              <SectionLabel>Coach today</SectionLabel>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/8 p-3.5">
              <Avatar initials={topProducer.initials} src={topProducer.photo} />
              <div className="flex-1">
                <div className="text-[13.5px] font-semibold text-white">{topProducer.name} — {topDebt.behaviorGap.toLowerCase()}</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-mist">
                  Pair her in role-play on the cost→close transition. She's strong everywhere else — this is a one-line fix worth <span className="text-gold-soft">{usdK(topDebt.premiumAtRisk)}/mo</span>.
                </p>
                <Link to="/producers/prd_sarah" className="mt-2 inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white">Open her diagnostic <ArrowRight size={12} /></Link>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Promises due */}
        <motion.div variants={rise}>
          <Card className="h-full p-5">
            <div className="mb-3 flex items-center gap-2">
              <Handshake size={15} className="text-amber" />
              <SectionLabel>Promises to keep today</SectionLabel>
            </div>
            <div className="space-y-2">
              {dueToday.map((p) => (
                <div key={p.id} className="flex items-center gap-2.5 rounded-lg border border-white/6 px-3 py-2">
                  <Clock size={13} className="shrink-0 text-amber" />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-fog">{p.ownerName}: {p.text.toLowerCase()} · {p.clientName.split(" ")[0]}</span>
                  <span className="shrink-0 font-mono text-[10px] text-mist">{p.dueAt.replace("Today, ", "")}</span>
                </div>
              ))}
            </div>
            <Link to="/promises" className="mt-3 inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white">Open the ledger <ArrowRight size={12} /></Link>
          </Card>
        </motion.div>

        {/* Verify today */}
        <motion.div variants={rise}>
          <Card className="h-full p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck size={15} className="text-blue" />
              <SectionLabel>Watch these calls today</SectionLabel>
            </div>
            <p className="mb-2 text-[12px] text-mist">Sarah's comparable quote calls that count toward her sprint:</p>
            <div className="space-y-2">
              {verifyToday.map((c) => (
                <div key={c.id} className="flex items-center gap-2.5 rounded-lg border border-white/6 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-fog">{c.callLabel}</span>
                  <span className="shrink-0 font-mono text-[10px] text-mist">{c.at.replace("Today, ", "")}</span>
                </div>
              ))}
              {verifyToday.length === 0 && <p className="text-[12px] text-mist">No comparable calls scheduled yet — window extends as they land.</p>}
            </div>
            <Link to="/verification/vw_sarah_close" className="mt-3 inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white">Open the window <ArrowRight size={12} /></Link>
          </Card>
        </motion.div>

        {/* Celebrate */}
        <motion.div variants={rise}>
          <Card className="h-full border-mint/20 p-5">
            <div className="mb-3 flex items-center gap-2">
              <PartyPopper size={15} className="text-mint" />
              <SectionLabel>Call out a win</SectionLabel>
            </div>
            <div className="rounded-xl border border-mint/15 bg-mint/[0.04] p-3.5">
              <p className="text-[13.5px] leading-relaxed text-fog">
                “Sarah locked in <span className="font-semibold text-white">two direct closes yesterday</span> —
                including <span className="italic">‘let's lock this in, I'll send the e-sign link while we're on the phone.’</span>
                {" "}That's exactly the habit. Everyone, that's the move.”
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Chip tone="mint">Momentum</Chip>
                <span className="text-[11px] text-mist">Recognition first — it's how the habit sticks.</span>
              </div>
            </div>
          </Card>
        </motion.div>
      </motion.div>

      <ComplianceNote>
        The huddle brief is generated from the same evidence and promises the team already trusts — it just puts them in the
        order a Morning Huddle runs. Coaching prompts are suggestions for a licensed manager, always human-led.
      </ComplianceNote>
    </div>
  );
}
