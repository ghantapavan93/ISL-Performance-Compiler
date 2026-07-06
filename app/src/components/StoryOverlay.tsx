import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X, Clapperboard, RotateCcw } from "lucide-react";
import { STORY, useStory } from "../state/story";

// ─────────────────────────────────────────────────────────────────────────────
// StoryOverlay — film-style act interstitial + bottom narrator bar.
// Turns the twelve modules into one continuous five-minute narrative.
// Each act opens on a real photograph, like a film establishing shot.
// ─────────────────────────────────────────────────────────────────────────────

// Establishing shot per act — a realistic image sets the scene before the module.
const ACT_BACKDROP = [
  "/img/desks-night.jpg", // I   the signal
  "/img/family-home.jpg", // II  Elizabeth
  "/img/handshake.jpg",   // III the promise
  "/img/office-team.jpg", // IV  the pattern
  "/img/analytics.jpg",   // V   proof
  "/img/meeting.jpg",     // VI  the sprint
  "/img/phone.jpg",       // VII next five calls
  "/img/analytics.jpg",   // VIII the number moves
  "/img/office.jpg",      // IX  compile
  "/img/office-team.jpg", // X   every agency
  "/img/desks-night.jpg", // XI  when things break
  "/img/hero-skyline.jpg",// Finale
];

export default function StoryOverlay() {
  const { index, step, next, prev, exit, start } = useStory();
  const navigate = useNavigate();
  const [curtain, setCurtain] = useState(false);
  const navRef = useRef(navigate);
  navRef.current = navigate;

  // On act change: raise the curtain, navigate beneath it, then reveal.
  // Depends on index only — navigate's identity changes on every route change
  // and must not retrigger (or cancel) the curtain sequence.
  useEffect(() => {
    if (index === null) return;
    const route = STORY[index].route;
    setCurtain(true);
    const nav = setTimeout(() => navRef.current(route), 420);
    const drop = setTimeout(() => setCurtain(false), 1500);
    return () => { clearTimeout(nav); clearTimeout(drop); };
  }, [index]);

  // Keyboard: ← → navigate acts, Esc exits.
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, next, prev, exit]);

  if (index === null || !step) return null;
  const isFinale = index === STORY.length - 1;

  return (
    <>
      {/* Act curtain */}
      <AnimatePresence>
        {curtain && (
          <motion.div
            key={`curtain-${index}`}
            className="fixed inset-0 z-[80] grid place-items-center overflow-hidden bg-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5, ease: "easeInOut" } }}
            transition={{ duration: 0.3 }}
          >
            {/* Establishing shot — a real photograph, slowly pushing in */}
            <motion.img
              src={ACT_BACKDROP[index] ?? ACT_BACKDROP[0]}
              alt=""
              initial={{ scale: 1.12, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.34 }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
              className="photo-dark absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/85" />
            <div className="grid-noise absolute inset-0 opacity-50" />
            <div className="absolute left-1/2 top-1/2 h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-[130px]" />
            <div className="relative px-6 text-center">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="label-caps mb-4 text-gold-soft!"
              >
                {step.act}
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-5xl italic tracking-tight text-white sm:text-6xl"
              >
                {step.title}
              </motion.h2>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.45, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flow-thread mx-auto mt-6 h-[2px] w-32 origin-center rounded-full"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Narrator bar */}
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4"
      >
        <div className="glass w-full max-w-3xl border-white/14 bg-ink-2/90! px-6 py-4 shadow-[0_30px_80px_-20px_rgb(2_6_16)]">
          <div className="flex items-start gap-4">
            <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-gold/30 bg-gold/10 text-gold-soft">
              <Clapperboard size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold/80">{step.act}</span>
                    <span className="font-display text-[17px] italic text-white">{step.title}</span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-fog">{step.narrative}</p>
                  {step.direction && (
                    <p className="mt-1.5 text-[11.5px] italic text-gold-soft/80">→ {step.direction}</p>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {STORY.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1 rounded-full transition-all duration-500 ${
                        i === index ? "w-6 bg-gold" : i < index ? "w-2 bg-gold/40" : "w-2 bg-white/12"
                      }`}
                    />
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    onClick={prev}
                    disabled={index === 0}
                    className="grid size-8 place-items-center rounded-lg border border-white/12 text-mist transition-colors hover:border-white/30 hover:text-white disabled:opacity-30"
                    aria-label="Previous act"
                  >
                    <ArrowLeft size={14} />
                  </button>
                  {isFinale ? (
                    <button
                      onClick={() => { start(); }}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-3 text-[12px] font-medium text-fog transition-colors hover:border-white/30 hover:text-white"
                    >
                      <RotateCcw size={12} /> Replay
                    </button>
                  ) : (
                    <button
                      onClick={next}
                      className="flex h-8 items-center gap-1.5 rounded-lg bg-gold px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-gold-soft"
                    >
                      Next act <ArrowRight size={13} />
                    </button>
                  )}
                  <button
                    onClick={exit}
                    className="grid size-8 place-items-center rounded-lg border border-white/12 text-mist transition-colors hover:border-white/30 hover:text-white"
                    aria-label="Exit story"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
