import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Trophy, Target, Sparkles, TrendingUp, Mic, ArrowRight, Heart, ShieldCheck } from "lucide-react";
import { producers, verificationWindows, outcomes, sprints } from "../lib/seed";
import { Card, Chip, PageHeader, SectionLabel, Avatar, ComplianceNote } from "../components/ui";
import { RingStat } from "../components/cinematic";
import { usdK } from "../lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// My Coaching — the producer's OWN view. Reframes "scoring" as growth: leads
// with strengths and wins, gives ONE focus (not a list of failures), and is
// explicitly framed as shared coaching, not surveillance. This is the morale
// answer to "my A-players will hate being graded by an algorithm."
// ─────────────────────────────────────────────────────────────────────────────

const strengths = [
  { step: "The Hook", score: 86 },
  { step: "Cost Presentation", score: 82 },
  { step: "Value Building", score: 78 },
  { step: "Multi-Lining", score: 71 },
];

export default function MyCoaching() {
  const me = producers.find((p) => p.id === "prd_sarah")!;
  const win = verificationWindows[0];
  const out = outcomes[0];
  const sprint = sprints[0];
  const wins = win.calls.filter((c) => c.state === "VERIFIED");
  const verified = wins.length;

  return (
    <div>
      <PageHeader
        kicker="My Coaching · Sarah"
        title="You're closing more. Here's your progress."
        sub="This is your view — built to help you win, not to grade you. It leads with what you're great at, gives you one thing to sharpen, and shows the momentum you've already built."
        right={<Chip tone="gold"><Heart size={11} /> Your growth</Chip>}
      />

      {/* Hero: the win, in your terms */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-mint/25 p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-mint/[0.08] via-gold/[0.04] to-transparent" />
          <div className="relative flex flex-wrap items-center gap-x-10 gap-y-4">
            <div className="flex items-center gap-4">
              <Avatar initials="SA" src={me.photo} size="size-14" />
              <div>
                <div className="text-lg font-semibold text-white">Nice work this sprint, Sarah.</div>
                <div className="text-[13px] text-mist">Same effort, sharper close — the numbers are moving with you.</div>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div>
                <div className="label-caps">Your close rate</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold text-white">17% → 27%</span>
                  <Chip tone="mint"><TrendingUp size={11} /> +10</Chip>
                </div>
              </div>
              <div>
                <div className="label-caps">Premium you're reclaiming</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-gold-soft">+{usdK(out ? 15000 : 0)}<span className="text-[13px] text-mist">/mo</span></div>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* Strengths first */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Trophy size={15} className="text-gold" />
              <SectionLabel>What you're already great at</SectionLabel>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-mist">
              Five of the six One Call Close steps are strong. Your hook and your cost presentation are some of the best on the team — this is why the fix is small.
            </p>
            <div className="mt-4 space-y-2.5">
              {strengths.map((s) => (
                <div key={s.step} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 text-[12.5px] text-fog">{s.step}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                    <motion.div className="h-full rounded-full bg-mint" initial={{ width: 0 }} whileInView={{ width: `${s.score}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
                  </div>
                  <span className="w-9 text-right font-mono text-[11px] text-mint">{s.score}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* The ONE focus */}
          <Card className="border-gold/25 p-5">
            <div className="flex items-center gap-2">
              <Target size={15} className="text-gold" />
              <SectionLabel className="text-gold-soft!">Your one focus this sprint</SectionLabel>
            </div>
            <p className="mt-2 text-[15px] font-medium leading-relaxed text-white">
              After you present the price, ask for the sale — or set the exact next step. That's the whole thing.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-rose/15 bg-rose/[0.04] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-rose">Swap this</div>
                <p className="mt-1 text-[13px] italic text-fog">“I'll send that over, take a look.”</p>
              </div>
              <div className="rounded-xl border border-mint/15 bg-mint/[0.04] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-mint">For this</div>
                <p className="mt-1 text-[13px] italic text-fog">“Would you like to get this started today?”</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12px] text-fog">
                <Mic size={13} className="text-gold" /> Today's role-play: {sprint.rolePlayPrompt.split(".")[0]}.
              </div>
            </div>
          </Card>

          {/* Your wins */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-mint" />
              <SectionLabel>Wins on the board — you already did this</SectionLabel>
            </div>
            <div className="mt-3 space-y-2.5">
              {wins.map((c) => (
                <div key={c.id} className="flex items-start gap-3 rounded-xl border border-mint/15 bg-mint/[0.03] p-3">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-mint" />
                  <div>
                    <div className="text-[12px] font-medium text-white">{c.callLabel}</div>
                    <p className="mt-0.5 text-[12.5px] italic text-fog">{c.evidenceSnippet}</p>
                  </div>
                  <Chip tone="mint">Verified</Chip>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          <Card className="p-5">
            <SectionLabel>Progress to your goal</SectionLabel>
            <div className="mt-4 flex justify-center">
              <RingStat value={verified} max={win.successThreshold} tone="mint" valueText={`${verified}/${win.successThreshold}`} label="Verified closes" sub={`${win.successThreshold - verified} more comparable call meets your sprint goal`} />
            </div>
          </Card>

          <Card className="border-mint/20 p-5">
            <div className="flex items-center gap-2">
              <Heart size={14} className="text-mint" />
              <SectionLabel>This is coaching, not surveillance</SectionLabel>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-mist">
              You and Natalie see the same thing — your progress, your wins, one focus. No hidden score, no ranking against teammates. The goal is your next great month, and the AI's read is always reviewed by a human before it counts.
            </p>
          </Card>

          <Card className="p-5">
            <SectionLabel>Where this shows up</SectionLabel>
            <div className="mt-3 space-y-2 text-[12.5px]">
              <Link to="/verification/vw_sarah_close" className="flex items-center justify-between text-blue-soft hover:text-white">Your next 5 calls <ArrowRight size={13} /></Link>
              <Link to="/outcomes/out_sarah" className="flex items-center justify-between text-blue-soft hover:text-white">Your outcome trend <ArrowRight size={13} /></Link>
              <Link to="/sprints/spr_direct_close" className="flex items-center justify-between text-blue-soft hover:text-white">Your sprint + training <ArrowRight size={13} /></Link>
            </div>
          </Card>
        </div>
      </div>

      <ComplianceNote>
        A producer's coaching view is private to them and their coach. Behavior reads are AI-suggested and human-approved,
        and are never used for automated discipline or ranking — they exist to help you close your next call.
      </ComplianceNote>
    </div>
  );
}
