import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion, useMotionValue, useSpring, useTransform, useReducedMotion,
} from "framer-motion";
import {
  PhoneCall, AudioLines, UserRound, Handshake, Radar, Rocket, ShieldCheck, TrendingUp,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Cinematic primitives — ported from the ShelfTrace control-plane design
// language: 3D tilt parallax, a live running pipeline, a streaming signal feed,
// and animated ring stats. Reduced-motion safe throughout.
// ─────────────────────────────────────────────────────────────────────────────

const EASE = [0.16, 1, 0.3, 1] as const;

// ── 3D tilt parallax card (pointer-tracked, spring-smoothed) ─────────────────
export function Tilt3D({ children, className = "", max = 6 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), { stiffness: 200, damping: 22 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), { stiffness: 200, damping: 22 });

  function onMove(e: React.MouseEvent) {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }
  function onLeave() { px.set(0); py.set(0); }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformPerspective: 1200, transformStyle: "preserve-3d" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── Live loop pipeline — the execution loop running, with a traveling signal ──
const STAGES = [
  { icon: PhoneCall, label: "Client call", metric: "47", sub: "today" },
  { icon: AudioLines, label: "CallJoyna", metric: "47", sub: "analyzed" },
  { icon: UserRound, label: "Capsule", metric: "3", sub: "updated" },
  { icon: Handshake, label: "Promise", metric: "4", sub: "tracked" },
  { icon: Radar, label: "Exec debt", metric: "3", sub: "detected" },
  { icon: Rocket, label: "Sprint", metric: "1", sub: "active" },
  { icon: ShieldCheck, label: "Verify", metric: "3/5", sub: "on track" },
  { icon: TrendingUp, label: "Outcome", metric: "+10", sub: "close pts" },
];

export function LiveLoopPipeline() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % STAGES.length), 900);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="glass relative overflow-hidden p-6">
      <div className="mb-5 flex items-center gap-2">
        <span className="pulse-dot size-1.5 rounded-full bg-mint" />
        <span className="label-caps">The loop, running live</span>
        <span className="ml-auto font-mono text-[10px] text-mist">Client call → CallJoyna → Capsule → Promise → Debt → Sprint → Verify → Outcome</span>
      </div>
      <div className="flex items-stretch justify-between gap-1 overflow-x-auto pb-1">
        {STAGES.map((s, i) => {
          const on = i === active;
          const endpoint = i === 0 || i === STAGES.length - 1;
          return (
            <div key={s.label} className="flex flex-1 items-center">
              <motion.div
                animate={{ y: on ? -3 : 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="relative flex min-w-[74px] flex-1 flex-col items-center gap-2 text-center"
              >
                <div className="relative">
                  <div className={`grid size-11 place-items-center rounded-2xl border backdrop-blur transition-colors duration-500 ${
                    on ? "border-gold/50 bg-gold/15 text-gold-soft" : endpoint ? "border-gold/25 bg-gold/8 text-gold-soft/80" : "border-white/12 bg-white/[0.04] text-blue-soft"
                  }`}>
                    <s.icon size={17} />
                  </div>
                  <motion.span
                    animate={{ opacity: on ? 0.75 : 0.25 }}
                    className={`absolute -bottom-1.5 left-1/2 h-2.5 w-9 -translate-x-1/2 rounded-full blur-md ${on ? "bg-gold/50" : "bg-blue/25"}`}
                  />
                </div>
                <div>
                  <div className="font-mono text-[13px] font-semibold text-white">{s.metric}</div>
                  <div className="text-[10px] font-medium text-fog">{s.label}</div>
                  <div className="text-[9px] text-mist">{s.sub}</div>
                </div>
              </motion.div>
              {i < STAGES.length - 1 && (
                <div className="relative mx-0.5 mt-[-30px] h-[2px] flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="flow-thread absolute inset-0"
                    animate={{ opacity: i === active || i === active - 1 ? 1 : 0.35 }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Streaming signal feed — CallJoyna-style events tick in live ──────────────
type Signal = { id: number; at: string; label: string; tone: "blue" | "gold" | "mint" | "amber" | "rose" };
const FEED_SCRIPT: Omit<Signal, "id" | "at">[] = [
  { label: "calljoyna.call.analyzed · quote presentation · Sarah", tone: "blue" },
  { label: "Promise extracted · “final bundle by 4 PM” · conf 0.96", tone: "gold" },
  { label: "Continuity capsule updated · Elizabeth W.", tone: "mint" },
  { label: "Execution-debt signal · direct close · 5 of 7", tone: "rose" },
  { label: "Verification call graded · A. Fontaine · VERIFIED", tone: "mint" },
  { label: "Retention-risk phrase · Grace O. · conf 0.88", tone: "amber" },
  { label: "calljoyna.call.analyzed · onboarding · Elena", tone: "blue" },
  { label: "Promise fulfilled on time · Robert D.", tone: "mint" },
  { label: "Idempotency key matched · duplicate parked", tone: "amber" },
  { label: "Bundle pivot missed · Marcus · review queued", tone: "rose" },
];
const toneDot = { blue: "bg-blue", gold: "bg-gold", mint: "bg-mint", amber: "bg-amber", rose: "bg-rose" };

export function SignalFeed() {
  const [items, setItems] = useState<Signal[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    // seed a few so it isn't empty on first paint
    const seed = FEED_SCRIPT.slice(0, 4).map((s, i) => ({ ...s, id: i, at: tick(-i) }));
    seq.current = 4;
    setItems(seed.reverse());
    const id = setInterval(() => {
      const template = FEED_SCRIPT[seq.current % FEED_SCRIPT.length];
      const next: Signal = { ...template, id: seq.current++, at: tick(0) };
      setItems((cur) => [next, ...cur].slice(0, 7));
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="glass overflow-hidden p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="pulse-dot size-1.5 rounded-full bg-mint" />
        <span className="label-caps">Live signal feed</span>
        <span className="ml-auto font-mono text-[10px] text-mist">ingestion · :4000</span>
      </div>
      <div className="space-y-1.5">
        {items.map((s, i) => (
          <motion.div
            key={s.id}
            layout
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: i === 0 ? 1 : 0.55 - i * 0.05, y: 0, height: "auto" }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex items-center gap-2.5 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2"
          >
            <span className={`size-1.5 shrink-0 rounded-full ${toneDot[s.tone]}`} />
            <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-fog">{s.label}</span>
            <span className="shrink-0 font-mono text-[9px] text-mist/70">{s.at}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// A stable-ish "clock" string without Date (keeps determinism friendly).
let clockBase = 41;
function tick(offset: number) {
  const s = (clockBase + offset * 7 + 120) % 60;
  const m = 20 + Math.floor((clockBase + offset * 7) / 60);
  clockBase = (clockBase + 1) % 60;
  return `1:${String(Math.abs(m)).padStart(2, "0")}:${String(Math.abs(s)).padStart(2, "0")} PM`;
}

// ── Ring stat — animated SVG progress ring behind a metric ───────────────────
export function RingStat({ value, max = 100, label, valueText, tone = "gold", sub }: {
  value: number; max?: number; label: string; valueText: string; sub?: string;
  tone?: "gold" | "blue" | "mint" | "rose" | "amber";
}) {
  const C = 2 * Math.PI * 15.9155;
  const pct = Math.max(0, Math.min(1, value / max));
  const stroke = { gold: "#e8b44f", blue: "#5b9dff", mint: "#3ecf8e", rose: "#f27d8a", amber: "#f0a44b" }[tone];
  return (
    <div className="glass glass-hover flex items-center gap-4 px-5 py-4">
      <div className="relative size-14 shrink-0">
        <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
          <circle cx="18" cy="18" r="15.9155" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
          <motion.circle
            cx="18" cy="18" r="15.9155" fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            whileInView={{ strokeDashoffset: C * (1 - pct) }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: EASE }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-[13px] font-semibold text-white">{valueText}</div>
      </div>
      <div className="min-w-0">
        <div className="label-caps">{label}</div>
        {sub && <div className="mt-1 text-[11px] leading-snug text-mist">{sub}</div>}
      </div>
    </div>
  );
}
