import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Quote, CheckCircle2, ChevronDown, ArrowUpRight, Wifi } from "lucide-react";
import { useStore } from "../state/store";
import { clients as seedClients } from "../lib/seed";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ConfidenceMeter, Button, ComplianceNote } from "../components/ui";
import { fetchPromises, fulfillPromiseLive, type LivePromise } from "../lib/api";

const FILTERS = ["ALL", "DUE_SOON", "OVERDUE", "OPEN", "FULFILLED"] as const;

// Unified row shape rendered by the JSX, sourced from live API or seed store.
interface Row {
  id: string; text: string; clientId: string | null; clientName: string; ownerName: string;
  status: string; dueLabel: string; sourceCallId: string | null; sourceQuote: string | null;
  confidence: number; patternNote?: string; escalation?: string;
  completionProof?: string | null; verifiedBy?: string | null;
}

const nameToClientId = new Map(seedClients.map((c) => [c.name, c.id]));

function fromLive(p: LivePromise): Row {
  return {
    id: p.id, text: p.text, clientId: nameToClientId.get(p.clientName) ?? null, clientName: p.clientName,
    ownerName: p.ownerName, status: p.status,
    dueLabel: p.status === "FULFILLED" ? "Fulfilled" : p.dueAt, sourceCallId: p.sourceCallId,
    sourceQuote: p.sourceQuote, confidence: p.confidence ?? 0, completionProof: p.completionProof, verifiedBy: p.verifiedBy,
  };
}

export default function PromiseLedger() {
  const { state, dispatch } = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [expanded, setExpanded] = useState<string | null>("prm_4pm_quote");
  const [live, setLive] = useState<LivePromise[] | null>(null);

  const load = () => { const ac = new AbortController(); fetchPromises(ac.signal).then((p) => p && setLive(p)); };
  useEffect(load, []);

  const all: Row[] = live
    ? live.map(fromLive)
    : state.promises.map((p) => ({ ...p, clientId: p.clientId }));

  const rows = all.filter((p) => filter === "ALL" || p.status === filter);
  const openCount = all.filter((p) => p.status !== "FULFILLED").length;
  const onTime = all.length ? Math.round((all.filter((p) => p.status === "FULFILLED").length / all.length) * 100) : 0;

  const fulfill = async (id: string) => {
    if (live) { await fulfillPromiseLive(id, "Marked fulfilled from ledger"); load(); }
    else dispatch({ type: "FULFILL_PROMISE", promiseId: id });
  };

  return (
    <div>
      <PageHeader
        kicker="Promise Ledger"
        title="Every promise made on a call, tracked to proof"
        sub="A task says “follow up.” The ledger says who promised what, to which client, by when, with the source quote from the transcript — and whether trust was kept."
        right={
          <div className="flex items-center gap-2">
            {live ? <Chip tone="mint" dot><Wifi size={11} /> Live from API</Chip> : <Chip tone="slate">Seeded</Chip>}
            <Chip tone="amber">{openCount} open · {onTime}% on time</Chip>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
              filter === f ? "border-gold/40 bg-gold/10 text-gold-soft" : "border-white/10 text-mist hover:text-fog"
            }`}
          >
            {f.replaceAll("_", " ")}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {rows.map((p) => {
            const isOpen = expanded === p.id;
            return (
              <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className={`overflow-hidden ${p.id === "prm_4pm_quote" ? "border-gold/30" : ""}`}>
                  <button
                    onClick={() => setExpanded(isOpen ? null : p.id)}
                    className="flex w-full items-center gap-4 px-5 py-4 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-medium text-white">{p.text}</span>
                        {p.id === "prm_4pm_quote" && <Chip tone="gold" dot>The 4:00 PM promise</Chip>}
                      </div>
                      <div className="mt-1 text-[12px] text-mist">
                        <Link to={`/clients/${p.clientId}`} className="text-blue-soft hover:text-white" onClick={(e) => e.stopPropagation()}>
                          {p.clientName}
                        </Link>
                        {" "}· owner {p.ownerName} · from <span className="font-mono text-[11px]">{p.sourceCallId}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusChip status={p.status} />
                      <span className="text-[11px] text-mist">{p.dueLabel}</span>
                    </div>
                    <ChevronDown size={15} className={`shrink-0 text-mist transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <div className="border-t border-white/6 px-5 py-4">
                          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
                            <div>
                              <SectionLabel>Source quote — extracted from transcript</SectionLabel>
                              <div className="mt-2 flex gap-2.5 rounded-xl bg-white/[0.03] p-3.5">
                                <Quote size={14} className="mt-0.5 shrink-0 text-gold" />
                                <p className="text-[13.5px] italic leading-relaxed text-fog">{p.sourceQuote}</p>
                              </div>
                              <div className="mt-3"><ConfidenceMeter value={p.confidence} label="Extraction confidence" /></div>
                              {p.patternNote && (
                                <p className="mt-3 text-[12px] leading-relaxed text-amber">{p.patternNote}</p>
                              )}
                              {p.escalation && (
                                <p className="mt-3 text-[12px] leading-relaxed text-rose">{p.escalation}</p>
                              )}
                            </div>
                            <div className="flex flex-col gap-3">
                              {p.completionProof ? (
                                <div className="rounded-xl border border-mint/20 bg-mint/5 p-3.5">
                                  <div className="flex items-center gap-2 text-[12px] font-medium text-mint">
                                    <CheckCircle2 size={13} /> Completion proof
                                  </div>
                                  <p className="mt-1 text-[12px] text-fog">{p.completionProof}</p>
                                  {p.verifiedBy && <p className="mt-1 text-[11px] text-mist">Human verified by {p.verifiedBy}</p>}
                                </div>
                              ) : (
                                <>
                                  <Button variant="gold" onClick={() => fulfill(p.id)}>
                                    Mark fulfilled with proof
                                  </Button>
                                  <p className="text-[11px] leading-relaxed text-mist">
                                    Fulfillment requires human verification. The decision is written to the audit trail.
                                  </p>
                                </>
                              )}
                              {p.clientId && (
                                <Link
                                  to={`/clients/${p.clientId}`}
                                  className="inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white"
                                >
                                  Open continuity capsule <ArrowUpRight size={12} />
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <ComplianceNote>
        Promises are extracted by AI with source quotes and confidence scores. Completion is verified by humans.
        Broken promises connect to producer execution patterns — see the Evidence Board for Sarah's vague follow-up pattern.
      </ComplianceNote>
    </div>
  );
}
