import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Radar, ShieldAlert, HeartPulse, BarChart3, Trophy, Store, Rocket } from "lucide-react";
import { Chip } from "./ui";

// ─────────────────────────────────────────────────────────────────────────────
// VisionShowcase — the roadmap as running software.
// Full-cinematic alternating rows: each future capability is a polished app
// "screenshot" (framed, live, animated) sitting on a photographic backdrop.
// Clearly labeled as concept — but rendered like a product that already ships.
// ─────────────────────────────────────────────────────────────────────────────

const EASE = [0.16, 1, 0.3, 1] as const;

function useCycle(n: number, ms = 2000) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setP((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms]);
  return p;
}

// ── App window frame — realistic product chrome around each mockup ───────────
function AppFrame({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className="glass overflow-hidden rounded-2xl border-white/12 shadow-[0_40px_100px_-30px_rgb(2_6_16)]">
      <div className="flex items-center gap-2 border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-rose/70" />
        <span className="size-2.5 rounded-full bg-amber/70" />
        <span className="size-2.5 rounded-full bg-mint/70" />
        <div className="ml-3 flex-1 rounded-md bg-ink/60 px-3 py-1 font-mono text-[10px] text-mist">
          compiler.isl<span className="text-gold-soft/80">{path}</span>
        </div>
        <span className="pulse-dot size-1.5 rounded-full bg-mint" />
        <span className="font-mono text-[9px] uppercase tracking-wider text-mist/70">live</span>
      </div>
      <div className="relative p-4">{children}</div>
    </div>
  );
}

function Bar({ label, v, tone }: { label: string; v: number; tone: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-14 shrink-0 font-mono text-[10px] text-mist">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/8">
        <motion.div className={`h-full rounded-full ${tone}`} animate={{ width: `${v}%` }} transition={{ duration: 1.1, ease: EASE }} />
      </div>
      <span className="w-9 shrink-0 text-right font-mono text-[10px] text-fog">{v}%</span>
    </div>
  );
}

// ── 1 · Product Opportunity Radar ───────────────────────────────────────────
function OpportunityMock() {
  const rows = [
    { c: "Elizabeth W.", from: "Home + Auto", to: "Umbrella review", conf: 0.91 },
    { c: "Robert D.", from: "Renters", to: "Auto bundle", conf: 0.86 },
    { c: "Grace O.", from: "Home", to: "Flood review", conf: 0.78 },
    { c: "T. Nguyen", from: "Auto", to: "Life review", conf: 0.72 },
  ];
  const phase = useCycle(rows.length + 1, 1500);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">Suggested review opportunities</div>
        <Chip tone="blue">{Math.min(phase, rows.length)} surfaced</Chip>
      </div>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <motion.div
            key={r.c}
            animate={{ opacity: i < phase ? 1 : 0.28, borderColor: i === phase - 1 ? "rgba(232,180,79,0.4)" : "rgba(255,255,255,0.06)" }}
            className="flex items-center gap-2.5 rounded-lg border bg-white/[0.02] px-3 py-2"
          >
            <span className="size-6 shrink-0 rounded-full bg-gradient-to-br from-blue/60 to-mint/40" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-fog">{r.c}</div>
              <div className="font-mono text-[9.5px] text-mist">{r.from} <span className="text-gold/70">→</span> {r.to}</div>
            </div>
            <div className={`text-right transition-opacity ${i < phase ? "opacity-100" : "opacity-0"}`}>
              <div className="font-mono text-[10px] text-mint">{Math.round(r.conf * 100)}%</div>
              <div className="text-[8.5px] text-mist">licensed agent</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ── 2 · Retention Risk Radar ────────────────────────────────────────────────
function RetentionMock() {
  const phase = useCycle(4, 1600);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">Grace O. · service call · live</div>
        <Chip tone={phase >= 1 ? "rose" : "slate"}>{phase >= 1 ? "risk 0.88" : "listening…"}</Chip>
      </div>
      <div className="space-y-1.5">
        <div className="rounded-lg bg-white/[0.02] px-3 py-2 text-[11px] italic text-mist">“My renewal went up again this year…”</div>
        <motion.div animate={{ backgroundColor: phase >= 1 ? "rgba(242,125,138,0.08)" : "rgba(255,255,255,0.02)" }} className="rounded-lg px-3 py-2 text-[11px] italic">
          <span className={phase >= 1 ? "text-rose" : "text-mist"}>“Another company quoted me lower.”</span>
        </motion.div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="font-mono text-[9px] uppercase tracking-wider text-mist">retention signal</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
          <motion.div className="h-full rounded-full bg-rose" animate={{ width: phase >= 1 ? "88%" : "12%" }} transition={{ duration: 0.9, ease: EASE }} />
        </div>
      </div>
      <AnimatePresence>
        {phase >= 2 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex items-center justify-between rounded-lg border border-mint/25 bg-mint/6 px-3 py-2">
            <span className="text-[11px] font-medium text-mint">Retention save playbook queued</span>
            <Chip tone="mint">manager review</Chip>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── 3 · Life Event Intelligence ─────────────────────────────────────────────
function LifeEventMock() {
  const events = [
    { e: "New home closing detected", src: "call_1042 · 06:12", op: "Home + Umbrella" },
    { e: "Teen driver mentioned", src: "call_1051 · 11:40", op: "Auto re-rate" },
    { e: "Small business registered", src: "call_1063 · 04:55", op: "General Liability" },
    { e: "New baby on the way", src: "call_1069 · 09:21", op: "Life review" },
  ];
  const phase = useCycle(events.length + 1, 1500);
  return (
    <div>
      <div className="mb-3 text-[11px] font-semibold text-white">Life-event feed → review opportunities</div>
      <div className="space-y-2">
        {events.map((ev, i) => (
          <motion.div key={ev.e} animate={{ opacity: i < phase ? 1 : 0.25, x: i < phase ? 0 : -6 }} className="flex items-center gap-2.5 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2">
            <span className={`size-1.5 rounded-full ${i < phase ? "bg-gold" : "bg-white/15"}`} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-fog">{ev.e}</div>
              <div className="font-mono text-[9px] text-mist">{ev.src}</div>
            </div>
            <span className={`shrink-0 text-[9.5px] transition-opacity ${i < phase ? "opacity-100 text-blue-soft" : "opacity-0"}`}>{ev.op}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ── 4 · Cross-Agency Benchmarking ───────────────────────────────────────────
function BenchmarkMock() {
  const phase = useCycle(2, 2600);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">Direct close rate · playbook v2.1</div>
        <Chip tone="gold">12 ISL agencies</Chip>
      </div>
      <div className="space-y-2.5">
        <Bar label="Irving" v={phase ? 84 : 62} tone="bg-gold" />
        <Bar label="Plano" v={phase ? 71 : 55} tone="bg-blue" />
        <Bar label="Austin" v={phase ? 66 : 48} tone="bg-mint" />
        <Bar label="Frisco" v={phase ? 59 : 44} tone="bg-white/40" />
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2.5">
        <span className="font-mono text-[9.5px] text-mist">network median</span>
        <span className="font-mono text-[11px] font-semibold text-fog">{phase ? "70%" : "52%"} <span className="text-mint">▲</span></span>
      </div>
    </div>
  );
}

// ── 5 · Best Producer Pattern Library ───────────────────────────────────────
function PatternMock() {
  const patterns = [
    { p: "Price presented monthly + annual, then the ask", lift: "+12% close", who: "Marcus · 22mo" },
    { p: "Referral framed as “who's complained about rates?”", lift: "+9% referrals", who: "Elena · 8mo" },
    { p: "Decision call booked before hanging up", lift: "+15% next-step", who: "top decile" },
  ];
  const phase = useCycle(patterns.length, 2300);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">Winning pattern → new playbook draft</div>
        <Chip tone="blue">{phase + 1}/{patterns.length}</Chip>
      </div>
      <div className="relative h-[120px]">
        <AnimatePresence mode="wait">
          <motion.div key={phase} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }} className="rounded-xl border border-gold/25 bg-gold/6 p-3.5">
            <div className="text-[12px] leading-relaxed text-fog">“{patterns[phase].p}”</div>
            <div className="mt-3 flex items-center justify-between">
              <Chip tone="gold">{patterns[phase].lift}</Chip>
              <span className="font-mono text-[9.5px] text-mist">learned from {patterns[phase].who}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── 6 · Playbook Marketplace ────────────────────────────────────────────────
function MarketplaceMock() {
  const mods = ["One Call Close", "Cancellation Save", "Ultimate Referral", "Life Cross-Sell", "Lead Follow-Up", "New Hire Ramp", "Onboarding Ask", "Google Review Ask"];
  const phase = useCycle(mods.length + 2, 900);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">ISL module marketplace</div>
        <Chip tone="mint">{Math.min(phase, mods.length)} activated</Chip>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {mods.map((m, i) => (
          <motion.div key={m} animate={{ borderColor: i < phase ? "rgba(62,207,142,0.3)" : "rgba(255,255,255,0.06)", backgroundColor: i < phase ? "rgba(62,207,142,0.06)" : "rgba(255,255,255,0.02)" }} className="flex items-center justify-between rounded-lg border px-2.5 py-2">
            <span className="truncate text-[10px] text-fog">{m}</span>
            <span className={`ml-1 font-mono text-[9px] ${i < phase ? "text-mint" : "text-mist/40"}`}>{i < phase ? "ON" : "—"}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ── 7 · New-Hire Ramp Verification ──────────────────────────────────────────
function RampMock() {
  const phase = useCycle(2, 2600);
  const spark = [46, 52, 58, 63, phase ? 71 : 63];
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold text-white">New producer · ramp · day {phase ? 19 : 12}</div>
        <Chip tone="mint">month 1 verified</Chip>
      </div>
      <div className="mb-3 flex items-center justify-between rounded-lg border border-mint/25 bg-mint/6 px-3 py-2">
        <span className="text-[11px] text-fog">Month 1 · predicted <span className="font-mono">$60k</span></span>
        <span className="font-mono text-[11px] text-mint">actual $63.4k</span>
      </div>
      <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] text-mist">
        <span>Month 2 goal · $100k</span>
        <span className="text-gold-soft">${phase ? "71" : "46"}k</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/8">
        <motion.div className="h-full rounded-full bg-gold" animate={{ width: `${phase ? 71 : 46}%` }} transition={{ duration: 1.1, ease: EASE }} />
      </div>
      <div className="mt-3 flex items-end gap-1">
        {spark.map((v, i) => (
          <motion.div key={i} className="flex-1 rounded-sm bg-blue/50" animate={{ height: v / 1.4 }} transition={{ duration: 0.8, delay: i * 0.05, ease: EASE }} style={{ minHeight: 6 }} />
        ))}
        <span className="ml-2 font-mono text-[9px] text-mist">daily stats</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const VISIONS = [
  { icon: Radar, title: "Product Opportunity Radar", path: "/opportunity-radar", note: "Client context becomes suggested review opportunities — Auto→Home bundle, Home→Umbrella, family→Life. Ranked by confidence, always routed to a licensed agent. Never automated advice.", img: "/img/house.jpg", Mock: OpportunityMock },
  { icon: ShieldAlert, title: "Retention Risk Radar", path: "/retention-radar", note: "“My rate went up” and “another company quoted me lower” trigger the retention playbook, a manager review, and a promise-ledger entry — before the renewal lapses.", img: "/img/phone.jpg", Mock: RetentionMock },
  { icon: HeartPulse, title: "Life Event Intelligence", path: "/life-events", note: "New home, teen driver, new business, new baby — detected in conversation and routed as a review opportunity for a licensed agent, with the source call attached.", img: "/img/family-home.jpg", Mock: LifeEventMock },
  { icon: BarChart3, title: "Cross-Agency Benchmarking", path: "/benchmarks", note: "Close rate by playbook, bundle discussion rate, promise fulfillment — compared across ISL agencies on the same versioned behaviors, so ISL becomes a performance platform, not just training.", img: "/img/desks-night.jpg", Mock: BenchmarkMock },
  { icon: Trophy, title: "Best Producer Pattern Library", path: "/pattern-library", note: "The system learns what top producers do differently on real calls, and ISL compiles those patterns into the next playbook version — an agency hive mind.", img: "/img/office-team.jpg", Mock: PatternMock },
  { icon: Store, title: "Playbook Marketplace", path: "/marketplace", note: "One Call Close, Cancellation Save, The Ultimate Referral Program, New Hire Ramp — agencies activate the modules they need, version-pinned per tenant.", img: "/img/meeting.jpg", Mock: MarketplaceMock },
  { icon: Rocket, title: "New-Hire Ramp Verification", path: "/ramp", note: "ISL agencies already set public ramp goals and post daily numbers. The compiler turns that culture into software: predictions vs verified actuals, every milestone audited.", img: "/img/handshake.jpg", Mock: RampMock },
];

export default function VisionShowcase() {
  return (
    <div className="mt-14">
      {/* Cinematic section intro */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: EASE }}
        className="relative mb-10 overflow-hidden rounded-3xl border border-white/10"
      >
        <img src="/img/hero-skyline.jpg" alt="" className="photo-dark absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        <div className="relative px-8 py-12">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={16} className="text-gold" />
            <span className="label-caps text-gold-soft/90!">Future vision</span>
            <Chip tone="slate">Concept · simulated data</Chip>
          </div>
          <h2 className="max-w-2xl font-display text-4xl leading-[1.08] tracking-tight text-white sm:text-[46px]">
            The roadmap this layer unlocks — <span className="iris-text">rendered as running software.</span>
          </h2>
          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-mist">
            Every capability below is a live, animated product screen on a real backdrop. Not slideware —
            a preview of where the connective execution layer goes next.
          </p>
        </div>
      </motion.div>

      {/* Alternating cinematic rows */}
      <div className="space-y-6">
        {VISIONS.map((v, i) => {
          const flip = i % 2 === 1;
          return (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.7, ease: EASE }}
              className="group relative overflow-hidden rounded-3xl border border-white/10"
            >
              <img
                src={v.img}
                alt=""
                className="photo-dark absolute inset-0 h-full w-full object-cover opacity-25 transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
              />
              <div className={`absolute inset-0 ${flip ? "bg-gradient-to-l" : "bg-gradient-to-r"} from-ink via-ink/90 to-ink/55`} />
              <div className="film-grain !absolute opacity-[0.04]" />

              <div className={`relative grid items-center gap-8 p-8 lg:grid-cols-2 ${flip ? "lg:[&>*:first-child]:order-2" : ""}`}>
                {/* Copy */}
                <div>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-11 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold-soft">
                      <v.icon size={19} />
                    </div>
                    <span className="font-display text-3xl italic text-white/25">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="text-[22px] font-semibold tracking-tight text-white">{v.title}</h3>
                  <p className="mt-3 max-w-md text-[14px] leading-relaxed text-mist">{v.note}</p>
                  <div className="mt-5 flex items-center gap-2">
                    <Chip tone="gold">Roadmap</Chip>
                    <span className="font-mono text-[10px] text-mist/70">preview · not yet shipped</span>
                  </div>
                </div>

                {/* Live app screenshot */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 14 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: 0.12, ease: EASE }}
                >
                  <AppFrame path={v.path}>
                    <v.Mock />
                  </AppFrame>
                </motion.div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
