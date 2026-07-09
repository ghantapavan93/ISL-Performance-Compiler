import { motion } from "framer-motion";
import { Telescope, TrendingUp, RefreshCw, UserPlus } from "lucide-react";
import { PageHeader, Chip, Card, SectionLabel, ComplianceNote } from "../components/ui";
import VisionShowcase from "../components/VisionShowcase";

// ─────────────────────────────────────────────────────────────────────────────
// Future Vision — the roadmap as its own destination. Open to every role, one
// click from anywhere. Frames the concept capabilities against the three ways
// ISL teaches agencies to grow, then hands off to the cinematic showcase.
// ─────────────────────────────────────────────────────────────────────────────

const LEVERS = [
  { icon: UserPlus, n: "1", way: "Get more clients", d: "Opportunity Radar, Life-Event Intelligence and the Pattern Library turn every conversation into a routed, licensed-agent review.", tone: "gold" as const },
  { icon: TrendingUp, n: "2", way: "Get clients to buy more", d: "Multi-lining and cross-sell surfaced from context — Auto→Home→Umbrella→Life — ranked by confidence, never automated advice.", tone: "blue" as const },
  { icon: RefreshCw, n: "3", way: "Get clients to renew", d: "Retention Risk Radar catches “my rate went up” live and queues the save playbook before the renewal ever lapses.", tone: "mint" as const },
];

export default function FutureVision() {
  return (
    <div>
      <PageHeader
        kicker="Future Vision · the roadmap"
        title="Where this layer goes next."
        sub="The connective layer that ships today is the foundation. This is what it unlocks — each capability rendered as a live, animated product screen, not a slide. Concept, honestly labelled; built on the exact same evidence-and-verification spine."
        right={<Chip tone="gold" dot><Telescope size={11} /> Concept roadmap</Chip>}
      />

      {/* The three growth levers ISL teaches — each served by what's ahead */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-2">
        <SectionLabel className="mb-3">The three ways ISL grows an agency — and what's coming to serve each</SectionLabel>
        <div className="grid gap-4 md:grid-cols-3">
          {LEVERS.map((l, i) => (
            <motion.div key={l.n} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}>
              <Card className="h-full p-5">
                <div className="flex items-center gap-3">
                  <div className={`grid size-10 place-items-center rounded-xl border bg-white/[0.03] ${l.tone === "gold" ? "border-gold/25 text-gold-soft" : l.tone === "blue" ? "border-blue/25 text-blue-soft" : "border-mint/25 text-mint"}`}>
                    <l.icon size={17} />
                  </div>
                  <span className="font-display text-2xl italic text-white/25">{l.n}</span>
                </div>
                <h3 className="mt-3 text-[15px] font-semibold text-white">{l.way}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist">{l.d}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* The cinematic showcase — seven running concept screens */}
      <VisionShowcase />

      <ComplianceNote>
        Everything on this page is concept, clearly labelled and running on simulated data. Every future capability keeps the same
        guardrails as the shipped product: the AI surfaces review opportunities for licensed agents — it never gives binding insurance
        advice and never contacts a client on its own. Nothing here is committed roadmap or a promise of delivery.
      </ComplianceNote>
    </div>
  );
}
