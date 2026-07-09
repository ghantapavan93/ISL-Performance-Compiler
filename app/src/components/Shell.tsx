import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  LayoutGrid, UserRound, Handshake, Radar, FileSearch, Rocket,
  ShieldCheck, TrendingUp, Layers, Building2, Activity, ScrollText, ChevronDown, Play,
  Sunrise, Heart, Waypoints, BarChart3, PhoneOutgoing, HeartPulse, Sparkles, Telescope,
} from "lucide-react";
import { useStore } from "../state/store";
import { useStory } from "../state/story";
import { users } from "../lib/seed";
import { Avatar, Chip } from "./ui";
import AuditDrawer from "./AuditDrawer";

// Route-aware cinematic backdrop — each screen carries a bespoke rendered image
// that "translates" the work happening on it, treated dark so content stays legible.
function routeBackdrop(pathname: string): string {
  if (pathname.startsWith("/command-center")) return "/img/bg/loop.png";
  if (pathname.startsWith("/copilot")) return "/img/bg/hero-aurora.png";
  if (pathname.startsWith("/vision")) return "/img/bg/hero-aurora.png";
  if (pathname.startsWith("/huddle")) return "/img/bg/call-signal.png";
  if (pathname.startsWith("/stats")) return "/img/bg/outcome.png";
  if (pathname.startsWith("/ramp")) return "/img/bg/loop.png";
  if (pathname.startsWith("/leads")) return "/img/bg/call-signal.png";
  if (pathname.startsWith("/retention")) return "/img/bg/promise.png";
  if (pathname.startsWith("/me")) return "/img/bg/outcome.png";
  if (pathname.startsWith("/clients")) return "/img/bg/call-signal.png";
  if (pathname.startsWith("/promises")) return "/img/bg/promise.png";
  if (pathname.startsWith("/producers")) return "/img/bg/execution-debt.png";
  if (pathname.startsWith("/evidence")) return "/img/bg/execution-debt.png";
  if (pathname.startsWith("/sprints")) return "/img/bg/loop.png";
  if (pathname.startsWith("/verification")) return "/img/bg/verification.png";
  if (pathname.startsWith("/outcomes")) return "/img/bg/outcome.png";
  if (pathname.startsWith("/playbooks")) return "/img/bg/playbook.png";
  if (pathname.startsWith("/architecture")) return "/img/bg/call-signal.png";
  if (pathname.startsWith("/rollout")) return "/img/bg/agency-scale.png";
  if (pathname.startsWith("/ops")) return "/img/bg/ops-reliability.png";
  return "/img/bg/hero-aurora.png";
}

const NAV = [
  { section: "Today", items: [
    { to: "/command-center", label: "Command Center", icon: LayoutGrid },
    { to: "/copilot", label: "Compiler Copilot", icon: Sparkles },
    { to: "/huddle", label: "Huddle Brief", icon: Sunrise },
    { to: "/stats", label: "Daily Stat Tracker", icon: BarChart3 },
    { to: "/me", label: "My Coaching", icon: Heart },
  ]},
  { section: "Operate", items: [
    { to: "/leads", label: "SDR Lead Cockpit", icon: PhoneOutgoing },
    { to: "/retention", label: "Retention Desk", icon: HeartPulse },
    { to: "/clients/cli_elizabeth", label: "Continuity Capsules", icon: UserRound },
    { to: "/promises", label: "Promise Ledger", icon: Handshake },
  ]},
  { section: "Coach", items: [
    { to: "/producers/prd_sarah", label: "Producer Diagnostic", icon: Radar },
    { to: "/evidence/debt_sarah_close", label: "Evidence Board", icon: FileSearch },
    { to: "/sprints/spr_direct_close", label: "Sprint Builder", icon: Rocket },
    { to: "/verification/vw_sarah_close", label: "Verification Window", icon: ShieldCheck },
    { to: "/outcomes/out_sarah", label: "Outcome Review", icon: TrendingUp },
    { to: "/ramp", label: "New-Hire Ramp", icon: Rocket },
  ]},
  { section: "Scale", items: [
    { to: "/playbooks", label: "Playbook Compiler", icon: Layers },
    { to: "/architecture", label: "How It Connects", icon: Waypoints },
    { to: "/rollout", label: "Rollout Control", icon: Building2 },
    { to: "/ops", label: "Ops & Reliability", icon: Activity },
  ]},
];

function RoleSwitcher() {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-left hover:border-white/20"
      >
        <Avatar initials={state.viewer.initials} i={0} size="size-8" src={state.viewer.photo} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-white">{state.viewer.name}</div>
          <div className="truncate text-[10px] text-mist">{state.viewer.title}</div>
        </div>
        <ChevronDown size={14} className={`text-mist transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
            className="absolute bottom-full left-0 right-0 z-30 mb-2 overflow-hidden rounded-xl border border-white/10 bg-ink-3 shadow-card"
          >
            <div className="label-caps px-3 pt-3 pb-1">View as role</div>
            {users.map((u, i) => (
              <button
                key={u.id}
                onClick={() => { dispatch({ type: "SET_VIEWER", userId: u.id }); setOpen(false); }}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-white/5 ${u.id === state.viewer.id ? "bg-white/5" : ""}`}
              >
                <Avatar initials={u.initials} i={i} size="size-7" src={u.photo} />
                <div>
                  <div className="text-[12px] font-medium text-fog">{u.name}</div>
                  <div className="text-[10px] text-mist">{u.title}</div>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Shell() {
  const [auditOpen, setAuditOpen] = useState(false);
  const { state } = useStore();
  const story = useStory();
  const location = useLocation();
  const isLead = state.viewer.role === "OWNER" || state.viewer.role === "TEAM_LEAD";

  // Scroll-linked parallax for the route backdrop — it drifts as you read.
  const { scrollY } = useScroll();
  const backdropY = useTransform(scrollY, [0, 800], [0, 110]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-ink">
      <div className="aurora-futurist" />
      <div className="film-grain" />
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-white/8 bg-ink-2/80 backdrop-blur-xl">
        <Link to="/" className="flex items-center gap-2.5 px-5 pb-5 pt-6">
          <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-gold to-amber text-ink">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 17 L9 9 L13 14 L20 5" />
            </svg>
          </div>
          <div>
            <div className="text-[13px] font-bold tracking-tight text-white">ISL Performance</div>
            <div className="-mt-0.5 text-[10px] tracking-[0.2em] text-gold/80">COMPILER</div>
          </div>
        </Link>

        <div className="mx-5 mb-4 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
          <div className="text-[10px] text-mist">Tenant</div>
          <div className="text-[12px] font-semibold text-fog">Cherchenko Demo Agency</div>
        </div>

        {/* Future Vision — deliberately top-level, gold-accented, every role */}
        <NavLink
          to="/vision"
          className={({ isActive }) =>
            `group mx-3 mb-4 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-all ${
              isActive
                ? "border-gold/55 bg-gold/15 text-white shadow-glow-gold"
                : "border-gold/25 bg-gradient-to-r from-gold/12 to-amber/[0.04] text-gold-soft hover:border-gold/45 hover:text-white"
            }`
          }
        >
          <Telescope size={15} />
          Future Vision
          <span className="ml-auto rounded-full bg-gold/20 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-gold-soft">ROADMAP</span>
        </NavLink>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {NAV.map((group) => {
            const items = isLead ? group.items : group.items.filter((i) => !["/rollout", "/ops"].includes(i.to));
            if (!items.length) return null;
            return (
              <div key={group.section}>
                <div className="label-caps px-2 pb-1.5">{group.section}</div>
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                        isActive ? "nav-active bg-white/8 font-medium text-white" : "text-mist hover:bg-white/4 hover:text-fog"
                      }`
                    }
                  >
                    <item.icon size={15} />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/8 px-4 py-4">
          <button
            onClick={() => setAuditOpen(true)}
            className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[12px] text-mist hover:border-white/25 hover:text-fog"
          >
            <ScrollText size={14} />
            Audit trail
            <span className="ml-auto rounded-full bg-white/8 px-2 py-0.5 font-mono text-[10px]">{state.audit.length}</span>
          </button>
          <RoleSwitcher />
        </div>
      </aside>

      {/* Main */}
      <main className="relative ml-60 min-w-0 flex-1">
        {/* Cinematic ambience — interior pages share the landing's atmosphere */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Route-aware realistic backdrop — a real photograph works behind every screen */}
          <AnimatePresence mode="wait">
            <motion.img
              key={routeBackdrop(location.pathname)}
              src={routeBackdrop(location.pathname)}
              alt=""
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 0.16, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="photo-dark absolute right-0 top-0 h-[560px] w-full max-w-[860px] object-cover"
              style={{
                y: backdropY,
                maskImage: "radial-gradient(120% 90% at 82% 8%, black 0%, transparent 68%)",
                WebkitMaskImage: "radial-gradient(120% 90% at 82% 8%, black 0%, transparent 68%)",
              }}
            />
          </AnimatePresence>
          <div className="grid-noise absolute inset-0 opacity-40" />
          <div className="absolute -top-48 left-1/3 h-[460px] w-[760px] rounded-full bg-blue/8 blur-[150px]" />
          <div className="absolute right-[-160px] top-[38%] h-[380px] w-[420px] rounded-full bg-gold/6 blur-[130px]" />
          <div className="absolute bottom-[-120px] left-[-100px] h-[340px] w-[460px] rounded-full bg-mint/5 blur-[140px]" />
        </div>

        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/6 bg-ink/80 px-8 py-3 backdrop-blur-xl">
          <Chip tone="mint" dot>CallJoyna events live</Chip>
          <Chip tone="slate">Seeded demo data</Chip>
          {story.index === null && (
            <button
              onClick={story.start}
              className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/30 bg-gold/8 px-3 py-1 text-[11px] font-semibold tracking-wide text-gold-soft transition-colors hover:bg-gold/15"
            >
              <Play size={10} fill="currentColor" /> Play the story
            </button>
          )}
          <div className="ml-auto hidden text-[11px] text-mist xl:block">
            AI suggests review opportunities for licensed agents — never binding insurance advice.
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16, clipPath: "inset(0% 0% 8% 0%)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`relative mx-auto max-w-6xl px-8 py-12 ${story.index !== null ? "pb-44" : ""}`}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <AuditDrawer open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}
