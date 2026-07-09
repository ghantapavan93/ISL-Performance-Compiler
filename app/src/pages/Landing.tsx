import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/SplitText";
import { useStory } from "../state/story";
import {
  ArrowRight, PhoneCall, AudioLines, UserRound, Radar, Rocket,
  ShieldCheck, TrendingUp, Handshake, FileSearch, Layers, Building2,
  Activity, LayoutGrid, Bot, GitBranch, Fingerprint, ScrollText,
  Car, Home, Umbrella, HeartPulse, Briefcase, Waves, Bike, Caravan, Building, Flame,
  Telescope, ShieldAlert, BarChart3, Trophy, Store,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);

// ── Count-up on scroll into view ─────────────────────────────────────────────
function useCountUp<T extends HTMLElement>(target: number, duration = 1700) {
  const [val, setVal] = useState(0);
  const ref = useRef<T>(null);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const step = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(target * eased);
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      }),
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, duration]);
  return [val, ref] as const;
}

// The real numbers, stated publicly by Insurance Sales Lab / Vlad's Story.
const NUMBERS = [
  { value: 15000, fmt: (v: number) => Math.round(v).toLocaleString() + "+", label: "Cold calls Vlad made", sub: "before the process existed" },
  { value: 152, fmt: (v: number) => String(Math.round(v)), label: "Policies in one month", sub: "his personal record" },
  { value: 27, fmt: (v: number) => String(Math.round(v)), label: "Sales producers on the team", sub: "writing every day" },
  { value: 60, fmt: (v: number) => "$" + Math.round(v) + "k", label: "Avg premium / producer / mo", sub: "never a producer below $40k" },
  { value: 1, fmt: (v: number) => "$" + v.toFixed(1) + "M+", label: "P&C premium written monthly", sub: "agency-wide" },
  { value: 6, fmt: (v: number) => String(Math.round(v)), label: "Step One Call Close", sub: "the behavior we verify" },
];

function StatCounter({ n }: { n: (typeof NUMBERS)[number] }) {
  const [val, ref] = useCountUp<HTMLDivElement>(n.value);
  return (
    <div ref={ref} className="stat-card glass p-6 text-center">
      <div className="font-mono text-4xl font-semibold tracking-tight text-white sm:text-5xl">
        <span className="iris-text">{n.fmt(val)}</span>
      </div>
      <div className="mt-2 text-[13px] font-medium text-fog">{n.label}</div>
      <div className="mt-0.5 text-[11px] text-mist">{n.sub}</div>
    </div>
  );
}

// The full lineup this agency writes (Farmers profile).
const PRODUCT_LINES = [
  { icon: Car, label: "Auto" }, { icon: Home, label: "Home" }, { icon: Building, label: "Renters" },
  { icon: Building2, label: "Condo" }, { icon: HeartPulse, label: "Life" }, { icon: Briefcase, label: "Business" },
  { icon: Umbrella, label: "Umbrella" }, { icon: Flame, label: "Flood" }, { icon: Bike, label: "Motorcycle" },
  { icon: Waves, label: "Boat / PWC" }, { icon: Caravan, label: "RV / Travel Trailer" }, { icon: ShieldCheck, label: "Workers Comp" },
];

// ── The loop: hero pipeline ──────────────────────────────────────────────────
const FLOW = [
  { icon: PhoneCall, label: "Client call" },
  { icon: AudioLines, label: "CallJoyna signal" },
  { icon: UserRound, label: "Continuity Capsule" },
  { icon: Radar, label: "Execution debt" },
  { icon: Rocket, label: "ISL sprint" },
  { icon: ShieldCheck, label: "Verification" },
  { icon: TrendingUp, label: "Outcome" },
];

const MODULES = [
  { icon: LayoutGrid, title: "Agency Command Center", desc: "Not more data — decisions. Where is execution breaking today?", to: "/command-center" },
  { icon: UserRound, title: "Client Continuity Capsule", desc: "The client never starts over. Context, promises, and the handoff warning travel with her.", to: "/clients/cli_elizabeth" },
  { icon: Handshake, title: "Promise Ledger", desc: "Every “I’ll send that by 4 PM” tracked from transcript to proof.", to: "/promises" },
  { icon: Radar, title: "Execution Debt Radar", desc: "The gap between what ISL teaches and what producers do on real calls.", to: "/producers/prd_sarah" },
  { icon: FileSearch, title: "Evidence Board", desc: "Transcript spans, expected vs observed behavior, confidence — and human approval.", to: "/evidence/debt_sarah_close" },
  { icon: Rocket, title: "ISL Sprint Builder", desc: "Execution debt becomes a manager-approved sprint with linked masterclasses and role-play.", to: "/sprints/spr_direct_close" },
  { icon: ShieldCheck, title: "Verification Window", desc: "Did the behavior actually change? The next five comparable calls decide.", to: "/verification/vw_sarah_close" },
  { icon: TrendingUp, title: "Outcome Review", desc: "Before and after, tied to Daily Stat-style results. Movement, honestly labeled.", to: "/outcomes/out_sarah" },
  { icon: Layers, title: "Playbook Compiler", desc: "ISL knowledge compiled into versioned, deployable software behavior.", to: "/playbooks" },
  { icon: Building2, title: "Agency Rollout Control", desc: "One agency's system, packaged for every agency — flags, roles, versions.", to: "/rollout" },
  { icon: Activity, title: "Ops & Reliability Console", desc: "Idempotent events, retry and replay, zero duplicate sprints.", to: "/ops" },
];

const GUARDRAILS = [
  { icon: Bot, title: "AI suggests, agents decide", desc: "The AI surfaces review opportunities for licensed agents. It never gives binding insurance advice and never contacts clients on its own." },
  { icon: ScrollText, title: "Every decision audited", desc: "Every AI output carries evidence, confidence, source, and playbook version. Every human approval or correction is a first-class audit event." },
  { icon: GitBranch, title: "Versioned playbooks", desc: "Producers are never scored against rules they weren't coached on. Findings cite the exact playbook version." },
  { icon: Fingerprint, title: "Idempotent by design", desc: "Duplicate event deliveries are parked by key. Replays recover failures without a second sprint ever being created." },
];

const FUTURE = [
  { icon: Radar, t: "Product Opportunity Radar", d: "Context → ranked review opportunities for a licensed agent." },
  { icon: ShieldAlert, t: "Retention Risk Radar", d: "“My rate went up” triggers the save playbook before renewal." },
  { icon: HeartPulse, t: "Life-Event Intelligence", d: "New home, teen driver, new baby — caught in conversation." },
  { icon: BarChart3, t: "Cross-Agency Benchmarking", d: "Verified behaviors compared across every ISL agency." },
  { icon: Trophy, t: "Best-Producer Pattern Library", d: "Top-producer moves compiled into the next playbook." },
  { icon: Store, t: "Playbook Marketplace", d: "Activate the ISL modules an agency needs, version-pinned." },
];

const VOCAB = [
  "One Call Close", "The Hook", "Value Building", "Multi-Lining", "Cost Presentation",
  "Asking for the Sale", "Referral Wrap-Up", "3 Daily Fundamentals", "Morning Huddle",
  "Daily Role-Play", "Mid-Day Recap", "Perfect Practice Coaching Call", "Lead Follow-Up Blueprint",
  "Daily Structure & Accountability", "Execution Debt", "Verification Window",
  "Promise Ledger", "Continuity Capsule",
];

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const story = useStory();

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Full cinematic motion — only when the visitor hasn't asked for reduced
      // motion. Under `reduce`, none of this runs and everything is already
      // visible (native scroll, no transforms), so the page stays fully usable.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Buttery inertia scroll + parallax engine (data-speed / data-lag).
        // smoothTouch:false → native scrolling on touch, so mobile stays crisp.
        const smoother = ScrollSmoother.create({
          wrapper: "#smooth-wrapper",
          content: "#smooth-content",
          smooth: 1.15,
          effects: true,
          smoothTouch: false,
          normalizeScroll: true,
        });

        // Hero headline — line-by-line reveal rising out of a clipped mask.
        // Split by LINES (not words) with GSAP's built-in mask so the gradient
        // <em> ("verified", background-clip:text) stays intact inside its line.
        const split = new SplitText(".hero-line", { type: "lines", mask: "lines", linesClass: "hero-splitline" });

        gsap.timeline({ defaults: { ease: "power3.out" } })
          .fromTo(".hero-kicker", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 })
          .fromTo(split.lines, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, "-=0.3")
          .fromTo(".hero-sub", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, "-=0.55")
          .fromTo(".hero-cta", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, "-=0.45")
          .fromTo(".flow-node", { y: 26, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, stagger: 0.09 }, "-=0.3")
          .fromTo(".flow-link", { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", duration: 0.4, stagger: 0.09 }, "<0.1");

        // Generic section reveals
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.fromTo(el, { y: 36, opacity: 0 }, {
            y: 0, opacity: 1, duration: 0.85, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 84%", once: true },
          });
        });

        // Clip-path magic — imagery unmasks top→bottom as it scrolls in.
        gsap.utils.toArray<HTMLElement>("[data-clip]").forEach((el) => {
          gsap.fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, {
            clipPath: "inset(0% 0% 0% 0%)", duration: 1.15, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 82%", once: true },
          });
        });

        // Module cards stagger
        gsap.set(".module-card", { y: 34, opacity: 0 });
        ScrollTrigger.batch(".module-card", { start: "top 88%", once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: "power3.out" }) });

        // Story steps
        gsap.set(".story-step", { x: -30, opacity: 0 });
        ScrollTrigger.batch(".story-step", { start: "top 85%", once: true, onEnter: (els) => gsap.to(els, { x: 0, opacity: 1, duration: 0.6, stagger: 0.12, ease: "power3.out" }) });

        // Stat cards — cinematic rise as the numbers section enters
        gsap.set(".stat-card", { y: 40, opacity: 0, scale: 0.96 });
        ScrollTrigger.batch(".stat-card", { start: "top 88%", once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.08, ease: "power3.out" }) });

        // Pinned thesis — the positioning statement holds while its lines light
        // up one by one, scrubbed to scroll. The signature "feel-good" timeline.
        gsap.set(".pos-line", { opacity: 0.16 });
        ScrollTrigger.create({
          trigger: ".pos-pin",
          start: "top top",
          end: "+=90%",
          pin: true,
          scrub: 0.8,
          animation: gsap.to(".pos-line", { opacity: 1, stagger: 0.4, ease: "none" }),
        });

        return () => { split.revert(); smoother.kill(); };
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative bg-ink">
      {/* Fixed cinema ambience — kept OUTSIDE the smoothed content so these
          position:fixed layers stay viewport-pinned (ScrollSmoother transforms
          #smooth-content, which would otherwise break `fixed`). */}
      <div className="aurora-futurist" />
      <div className="film-grain" />

      <div id="smooth-wrapper">
      <div id="smooth-content" className="relative overflow-hidden">
      {/* Hero backdrop — drifts at a slower rate via ScrollSmoother data-speed */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src="/img/bg/hero-aurora.png"
          alt=""
          data-speed="0.75"
          className="hero-aurora photo-fade-b absolute inset-x-0 top-0 h-[760px] w-full object-cover opacity-45"
        />
        <div className="grid-noise absolute inset-0 opacity-60" />
        <div data-speed="0.9" className="absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-blue/10 blur-[140px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-amber text-ink">
            <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 17 L9 9 L13 14 L20 5" />
            </svg>
          </div>
          <div>
            <div className="text-[14px] font-bold tracking-tight text-white">ISL Performance Compiler</div>
            <div className="text-[10px] tracking-[0.25em] text-gold/70">EXECUTION LAYER</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-[12px] text-mist sm:block">A public product hypothesis · seeded demo</span>
          <Link
            to="/command-center"
            className="rounded-lg border border-white/15 px-4 py-2 text-[13px] font-medium text-fog transition-colors hover:border-gold/50 hover:text-white"
          >
            Enter the demo
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-16 text-center sm:pt-24">
        <div className="hero-kicker mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/8 px-4 py-1.5 text-[12px] font-medium tracking-wide text-gold-soft">
          <span className="pulse-dot size-1.5 rounded-full bg-gold" />
          Built for the ISL operating system — CallJoyna · Daily Stats · SOP Vault
        </div>
        <h1 className="mx-auto max-w-4xl text-balance text-5xl font-semibold leading-[1.06] tracking-tight text-white sm:text-6xl">
          <span className="hero-line block">Turn Insurance Sales Lab playbooks</span>
          <span className="hero-line block">
            into <em className="iris-text font-display font-normal italic">verified</em> agency execution.
          </span>
        </h1>
        <p className="hero-sub mx-auto mt-7 max-w-2xl text-balance text-[17px] leading-relaxed text-mist">
          Preserve client context, track promises, detect execution debt, launch coaching sprints,
          verify future calls, and measure business outcomes — across every agency.
        </p>
        <div className="mt-9 flex items-center justify-center gap-3">
          <button
            onClick={story.start}
            className="hero-cta group inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-[14px] font-semibold text-ink shadow-glow-gold transition-all hover:bg-gold-soft"
          >
            Play the story — five minutes
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </button>
          <Link
            to="/command-center"
            className="hero-cta rounded-xl border border-white/15 px-6 py-3.5 text-[14px] font-medium text-fog transition-colors hover:border-white/30 hover:text-white"
          >
            Explore freely
          </Link>
        </div>

        {/* The loop pipeline */}
        <div className="relative mx-auto mt-20 max-w-5xl">
          <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
            {FLOW.map((f, i) => (
              <div key={f.label} className="flex flex-1 items-center">
                <div className="flow-node flex min-w-[86px] flex-col items-center gap-2.5">
                  <div className="relative">
                    <div className={`grid size-12 place-items-center rounded-2xl border backdrop-blur ${
                      i === 0 || i === 6
                        ? "border-gold/35 bg-gold/10 text-gold-soft"
                        : "border-white/12 bg-white/[0.04] text-blue-soft"
                    }`}>
                      <f.icon size={19} />
                    </div>
                    <span className={`pedestal-glow absolute -bottom-2 left-1/2 h-3 w-10 -translate-x-1/2 rounded-full blur-md ${
                      i === 0 || i === 6 ? "bg-gold/35" : "bg-blue/25"
                    }`} />
                  </div>
                  <span className="text-[11px] font-medium text-mist">{f.label}</span>
                </div>
                {i < FLOW.length - 1 && (
                  <div className="flow-link flow-thread relative mx-1 mt-[-22px] h-[2px] flex-1 rounded-full" />
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Vocabulary marquee */}
      <div className="relative z-10 border-y border-white/6 bg-white/[0.015] py-4">
        <div className="flex overflow-hidden">
          <div className="marquee flex shrink-0 items-center gap-10 pr-10">
            {[...VOCAB, ...VOCAB].map((v, i) => (
              <span key={i} className="whitespace-nowrap text-[12px] font-medium tracking-[0.14em] text-mist/60 uppercase">
                {v} <span className="ml-10 text-gold/40">·</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* The origin insight — Vlad's actual founding diagnostic (verified) */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 py-28 text-center">
        <div data-reveal className="label-caps mb-6">Where the whole system started</div>
        <p data-reveal className="text-balance font-display text-[30px] leading-snug tracking-tight text-white sm:text-[40px]">
          Vlad's producers sat in the office <span className="text-mist">8 hours a day</span> —
          but spent <span className="text-gold-soft">one hour</span> on the phone.
        </p>
        <p data-reveal className="mx-auto mt-6 max-w-2xl text-[16px] leading-relaxed text-mist">
          The whole operating system exists to answer one question he asked out loud:
          <span className="text-fog"> “How do I get my producers to spend 7 hours a day on the phone,
          quoting one new prospect every hour?”</span>
        </p>
        <div data-reveal className="mx-auto mt-9 flex max-w-md items-center gap-4">
          <div className="flex-1 rounded-2xl border border-rose/20 bg-rose/[0.05] p-4">
            <div className="font-mono text-3xl font-semibold text-rose">1 hr</div>
            <div className="mt-1 text-[11px] text-mist">on the phone · the leak</div>
          </div>
          <div className="flow-thread h-[2px] w-10 shrink-0 rounded-full" />
          <div className="flex-1 rounded-2xl border border-mint/25 bg-mint/[0.06] p-4">
            <div className="font-mono text-3xl font-semibold text-mint">7 hrs</div>
            <div className="mt-1 text-[11px] text-mist">quoting · the goal</div>
          </div>
        </div>
        <p data-reveal className="mx-auto mt-8 max-w-xl text-[14px] leading-relaxed text-fog">
          That gap — between the day that's paid for and the hour that's actually sold — is
          <span className="text-gold-soft"> execution debt</span>. This is the layer that measures it,
          closes it, and proves it stayed closed.
        </p>
      </section>

      {/* By the numbers — real research, animated on scroll */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-28 pt-4">
        <div data-reveal className="mb-12 text-center">
          <div className="label-caps mb-3">The operating system this sits on top of</div>
          <h2 className="mx-auto max-w-3xl text-balance font-display text-4xl tracking-tight text-white sm:text-[46px]">
            Insurance Sales Lab already built a machine. <span className="text-mist">We built the layer that proves it.</span>
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBERS.map((n) => <StatCounter key={n.label} n={n} />)}
        </div>
        <p data-reveal className="mx-auto mt-8 max-w-2xl text-center text-[12px] leading-relaxed text-mist/70">
          Figures stated publicly by Insurance Sales Lab and Vlad's Story. We didn't invent them —
          the Performance Compiler is the layer that verifies the behaviors behind numbers like these,
          call by call.
        </p>
      </section>

      {/* Product catalog — the full lineup, real */}
      <section className="relative z-10 border-t border-white/6 bg-ink-2/40 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="label-caps mb-3">Every line this agency writes</div>
              <h2 className="font-display text-4xl tracking-tight text-white sm:text-[42px]">One layer, every product line.</h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-mist">
              Auto to Umbrella, Boat to Workers Comp — the compiler speaks the real Farmers lineup, so every
              coaching behavior and review opportunity is grounded in what the agency actually sells.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PRODUCT_LINES.map((p, i) => (
              <div key={p.label} data-reveal className="glass glass-hover flex flex-col items-center gap-2.5 p-5 text-center" style={{ transitionDelay: `${i * 20}ms` }}>
                <div className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                  <p.icon size={18} />
                </div>
                <span className="text-[12.5px] font-medium text-fog">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Positioning statement — pinned thesis */}
      <section className="pos-pin relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-28 sm:py-36">
        <div className="label-caps mb-8 text-center">The connective layer — not a replacement</div>
        <div className="space-y-4 text-center text-[26px] font-medium leading-snug tracking-tight text-white sm:text-[32px]">
          <p className="pos-line"><span className="text-blue-soft">CallJoyna</span> captures the conversation.</p>
          <p className="pos-line"><span className="text-gold-soft">ISL</span> teaches the behavior.</p>
          <p className="pos-line"><span className="text-mint">Daily Stats</span> show the result.</p>
          <p className="pos-line pt-4 font-display text-[30px] italic sm:text-[38px]">
            <span className="iris-text">The Performance Compiler closes the loop.</span>
          </p>
        </div>
        <p className="pos-line mx-auto mt-10 max-w-2xl text-center text-[15px] leading-relaxed text-mist">
          It preserves client context, tracks promises, detects execution debt, assigns the right sprint,
          verifies future calls, and shows whether the business outcome improved. Because as ISL puts it —
          <span className="text-fog"> training is not something you've done, it's something you do.</span>
        </p>
      </section>

      {/* The survey — the founder's own words as the thesis */}
      <section className="relative z-10 border-t border-white/6 bg-ink-2/40 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div data-reveal className="mb-8 text-center">
            <div className="label-caps mb-3">Straight from the field</div>
            <h2 className="mx-auto max-w-3xl text-balance font-display text-3xl tracking-tight text-white sm:text-4xl">
              When ISL surveyed agency owners on why first calls die, they answered:
            </h2>
          </div>
          <div data-reveal className="grid gap-3 sm:grid-cols-3">
            {[
              "“My team members don't ask for the sale correctly…”",
              "“They don't overcome objections very well…”",
              "“They let their prospects off the hook too easy…”",
            ].map((q) => (
              <div key={q} className="glass p-5">
                <p className="font-display text-[17px] italic leading-relaxed text-fog">{q}</p>
              </div>
            ))}
          </div>
          <p data-reveal className="mx-auto mt-8 max-w-2xl text-center text-[14.5px] leading-relaxed text-mist">
            Every one of those is a <span className="text-gold-soft">behavior</span> — observable on a call, teachable in a sprint,
            verifiable on the next five. ISL's promise is closing in the first call{" "}
            <span className="text-fog">even when the price is higher</span> — this compiler proves the behaviors
            behind that promise are actually happening.
          </p>
        </div>
      </section>

      {/* Product lines — real lives, real photography */}
      <section className="relative z-10 border-t border-white/6 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="label-caps mb-3">The lines this agency actually writes</div>
              <h2 className="font-display text-4xl tracking-tight text-white sm:text-[42px]">
                Real households. Real coverage decisions.
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-mist">
              Auto, Home, Renters, Condo, Life, Umbrella, Business — the compiler speaks the product
              language of a Farmers agency, not a generic CRM.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { img: "/img/house.jpg", label: "Home + Auto bundle", note: "Elizabeth's comparison — promised by 4:00 PM" },
              { img: "/img/car.jpg", label: "Auto quote presentations", note: "Where Sarah's direct close is verified" },
              { img: "/img/family-home.jpg", label: "Life & Umbrella review", note: "Suggested opportunities for licensed agents" },
            ].map((p) => (
              <div key={p.label} data-clip className="group relative h-60 overflow-hidden rounded-2xl border border-white/10">
                <img
                  src={p.img}
                  alt=""
                  className="photo-dark h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="text-[15px] font-semibold text-white">{p.label}</div>
                  <div className="mt-1 text-[12px] text-mist">{p.note}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo story */}
      <section id="story" className="relative z-10 border-t border-white/6 bg-ink-2/50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-14 max-w-2xl">
            <div className="label-caps mb-3">One story, end to end</div>
            <h2 className="font-display text-4xl tracking-tight text-white sm:text-[42px]">
              Elizabeth is tired of long insurance calls.
              <span className="block text-mist">Here's how the loop protects her — and coaches Sarah.</span>
            </h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {[
              { n: "01", t: "The call happens", d: "Elizabeth wants a Home + Auto bundle. She prefers text, has repeated her story twice already, and Sarah promises the final quote by 4:00 PM. CallJoyna captures it all.", link: "/clients/cli_elizabeth", label: "Her Continuity Capsule", img: "/img/phone.jpg" },
              { n: "02", t: "The promise is tracked", d: "“I'll have that final bundle comparison over to you by 4 o'clock” becomes a ledger entry with the source quote, an owner, a deadline, and a confidence score.", link: "/promises", label: "The Promise Ledger", img: "/img/handshake.jpg" },
              { n: "03", t: "The pattern is caught", d: "Sarah's activity is strong — but 5 of 7 comparable quote calls end in a vague follow-up instead of an ask. That's execution debt, with transcript evidence.", link: "/evidence/debt_sarah_close", label: "The Evidence Board", img: "/img/analytics.jpg" },
              { n: "04", t: "The loop closes", d: "Natalie approves the Direct Close Sprint. The next five comparable calls are verified. Close rate moves 17% → 27%, and the behavior ships as a versioned playbook.", link: "/verification/vw_sarah_close", label: "The Verification Window", img: "/img/office-team.jpg" },
            ].map((s) => (
              <div key={s.n} className="story-step glass glass-hover overflow-hidden">
                <div className="relative h-40 overflow-hidden border-b border-white/8">
                  <img src={s.img} alt="" className="photo-dark h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-2/95 via-ink-2/20 to-transparent" />
                  <span className="absolute bottom-3 left-6 font-display text-4xl italic text-gold/80">{s.n}</span>
                </div>
                <div className="p-7 pt-5">
                  <h3 className="text-[17px] font-semibold text-white">{s.t}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-mist">{s.d}</p>
                  <Link to={s.link} className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-blue-soft hover:text-white">
                    {s.label} <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules */}
      <section className="relative z-10 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="label-caps mb-3">The operating layer</div>
              <h2 className="font-display text-4xl tracking-tight text-white sm:text-[42px]">Eleven modules. One loop.</h2>
            </div>
            <p className="max-w-md text-[13.5px] leading-relaxed text-mist">
              Not a CallJoyna clone. Not a CRM. Not a training library. Each module exists to move a real call
              insight into verified execution.
            </p>
          </div>

          {/* Vlad's own growth model, mapped to the modules that serve it */}
          <div data-reveal className="mb-10 grid gap-3 sm:grid-cols-3">
            {[
              { n: "1", way: "Get more clients", served: "Command Center · Promise Ledger · Direct Close verification" },
              { n: "2", way: "Get clients to buy more policies", served: "Multi-lining evidence · Product Opportunity Radar" },
              { n: "3", way: "Get clients to renew more times", served: "Continuity Capsule · Retention Risk Radar" },
            ].map((w) => (
              <div key={w.n} className="glass flex items-start gap-3.5 p-4">
                <span className="font-display text-2xl italic text-gold/70">{w.n}</span>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">{w.way}</div>
                  <div className="mt-1 text-[11.5px] leading-relaxed text-mist">{w.served}</div>
                </div>
              </div>
            ))}
          </div>
          <p data-reveal className="mb-8 -mt-4 text-[11px] text-mist/70">
            The three ways ISL teaches agencies to grow — each one served by a module below.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <Link key={m.title} to={m.to} className="module-card group">
                <div className="glass glass-hover h-full p-6">
                  <div className="flex items-center justify-between">
                    <div className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                      <m.icon size={17} />
                    </div>
                    <ArrowRight size={15} className="text-mist opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-white">{m.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-mist">{m.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Guardrails */}
      <section className="relative z-10 border-t border-white/6 bg-ink-2/50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-12 max-w-2xl">
            <div className="label-caps mb-3">Built to be trusted</div>
            <h2 className="font-display text-4xl tracking-tight text-white sm:text-[42px]">
              AI with evidence, humans in control.
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {GUARDRAILS.map((g) => (
              <div key={g.title} data-reveal className="glass p-6">
                <div className="flex items-center gap-3">
                  <div className="grid size-9 place-items-center rounded-lg border border-blue/25 bg-blue/8 text-blue-soft">
                    <g.icon size={16} />
                  </div>
                  <h3 className="text-[15px] font-semibold text-white">{g.title}</h3>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-mist">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Future vision teaser — front-and-center, links to the full page */}
      <section className="relative z-10 overflow-hidden border-t border-white/6 py-24">
        <img src="/img/hero-skyline.jpg" alt="" data-speed="0.85" className="photo-dark absolute inset-0 h-full w-full object-cover opacity-[0.14]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/70 to-ink" />
        <div className="relative mx-auto max-w-6xl px-6">
          <div data-reveal className="mb-10 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="label-caps mb-3 text-gold-soft/90!">Future vision</div>
              <h2 className="font-display text-4xl leading-[1.08] tracking-tight text-white sm:text-[46px]">
                The roadmap this layer unlocks — <span className="iris-text">rendered as running software.</span>
              </h2>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-mist">
                Not slideware. Every future capability is a live, animated product screen — a preview of where the
                connective execution layer goes next.
              </p>
            </div>
            <Link
              to="/vision"
              className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-[14px] font-semibold text-ink shadow-glow-gold transition-all hover:bg-gold-soft"
            >
              <Telescope size={16} /> Explore the Future Vision
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FUTURE.map((f, i) => (
              <div key={f.t} data-reveal className="glass glass-hover p-5" style={{ transitionDelay: `${i * 30}ms` }}>
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl border border-gold/25 bg-gold/8 text-gold-soft">
                    <f.icon size={17} />
                  </div>
                  <h3 className="text-[14px] font-semibold text-white">{f.t}</h3>
                </div>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-mist">{f.d}</p>
              </div>
            ))}
          </div>
          <p data-reveal className="mt-6 text-center text-[12px] text-mist/70">
            Concept · simulated data · seven running screens on the full <Link to="/vision" className="text-gold-soft underline decoration-gold/30 underline-offset-2 hover:text-white">Future Vision</Link> page.
          </p>
        </div>
      </section>

      {/* Honesty + CTA */}
      <section className="relative z-10 overflow-hidden py-28">
        <img src="/img/office.jpg" alt="" className="photo-dark absolute inset-0 h-full w-full object-cover opacity-[0.08]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-ink" />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <div data-reveal>
            <div className="label-caps mb-4">A public product hypothesis</div>
            <p className="text-balance font-display text-2xl italic leading-relaxed text-fog sm:text-[28px]">
              “ISL, CallJoyna, Daily Stats and the SOP Vault already carry the major pieces.
              This prototype doesn't rebuild any of them — it's how I would connect them into
              verified execution, built from public research.”
            </p>
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                onClick={story.start}
                className="group inline-flex items-center gap-2 rounded-xl bg-gold px-7 py-4 text-[14px] font-semibold text-ink shadow-glow-gold transition-all hover:bg-gold-soft"
              >
                Play the five-minute story
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/6 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-[11.5px] text-mist">
          <span>ISL Performance Compiler — prototype · seeded demo data · Cherchenko Demo Agency</span>
          <span>No binding insurance advice. AI suggests review opportunities for licensed agents.</span>
        </div>
      </footer>
      </div>{/* #smooth-content */}
      </div>{/* #smooth-wrapper */}
    </div>
  );
}
