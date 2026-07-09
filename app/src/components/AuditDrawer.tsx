import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Bot, User as UserIcon, Cpu, Wifi, ShieldCheck, ShieldAlert } from "lucide-react";
import { useStore } from "../state/store";
import { Chip, SectionLabel } from "./ui";
import { fetchAuditTrail, verifyAuditChainLive, type LiveAudit, type LiveAuditChain } from "../lib/api";

const actorIcon = { AI: Bot, HUMAN: UserIcon, SYSTEM: Cpu };
const actorTone = { AI: "blue", HUMAN: "gold", SYSTEM: "slate" } as const;

export default function AuditDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useStore();
  const [liveAudit, setLiveAudit] = useState<LiveAudit[] | null>(null);
  const [chain, setChain] = useState<LiveAuditChain | null>(null);

  // Refresh from the live backend each time the drawer opens, so real mutations
  // (evidence approvals, sprint approvals, playbook publishes) appear here — and
  // re-verify the tamper-evident hash chain.
  useEffect(() => {
    if (!open) return;
    const ac = new AbortController();
    fetchAuditTrail(ac.signal).then((a) => a && setLiveAudit(a));
    verifyAuditChainLive("agy_cherchenko_demo", ac.signal).then((c) => c && setChain(c));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); ac.abort(); };
  }, [open, onClose]);

  const events = liveAudit ?? state.audit;
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Audit trail"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-ink-2/95 backdrop-blur-xl"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <div className="flex items-center justify-between border-b border-white/8 px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <SectionLabel>Audit trail</SectionLabel>
                  {liveAudit && <Chip tone="mint" dot><Wifi size={10} /> live</Chip>}
                  {chain && (chain.ok
                    ? <Chip tone="mint"><ShieldCheck size={10} /> chain verified · {chain.length}</Chip>
                    : <Chip tone="rose" dot><ShieldAlert size={10} /> tamper at #{chain.brokenAt}</Chip>)}
                </div>
                <div className="mt-1 text-lg font-semibold text-white">Every AI + human decision</div>
              </div>
              <button onClick={onClose} className="rounded-lg border border-white/10 p-2 text-mist hover:text-white">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <ol className="relative space-y-5 border-l border-white/10 pl-5">
                {events.map((e) => {
                  const at = e.actorType as keyof typeof actorIcon;
                  const Icon = actorIcon[at];
                  return (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[27px] top-0.5 grid size-4 place-items-center rounded-full border border-white/15 bg-ink-3">
                        <Icon size={9} className="text-mist" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip tone={actorTone[at]}>{e.actor}</Chip>
                        <span className="font-mono text-[10px] tracking-wide text-mist">{e.action}</span>
                        <span className="ml-auto text-[10px] text-mist/70">{e.at}</span>
                      </div>
                      <div className="mt-1.5 text-[13px] font-medium text-fog">{e.target}</div>
                      <p className="mt-1 text-xs leading-relaxed text-mist">{e.detail}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="border-t border-white/8 px-6 py-4 text-[11px] leading-relaxed text-mist">
              Append-only + hash-chained (each entry chains to the previous by sha256, so any edit to a past record
              is detectable). Tamper-evident, not immutable — production would anchor to a WORM store or transparency log.
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
