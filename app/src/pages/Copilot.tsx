import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, Bot, ArrowUpRight, Search, ShieldCheck, Quote, Cpu } from "lucide-react";
import { useStore } from "../state/store";
import { Card, Chip, PageHeader, SectionLabel, ComplianceNote } from "../components/ui";
import { askCompilerLive, fetchAiStatus, type LiveAssistantAnswer, type LiveAiStatus, type ChatTurn } from "../lib/api";

// ─────────────────────────────────────────────────────────────────────────────
// Compiler Copilot — a retrieval-augmented assistant grounded in the agency's
// own records. Ask a question; it retrieves the relevant records, answers only
// from them, and cites each source with a clickable link. It never invents, and
// it won't give licensed advice. Premium, scannable, honest about being RAG.
// ─────────────────────────────────────────────────────────────────────────────

interface Msg {
  role: "user" | "assistant";
  text: string;
  data?: LiveAssistantAnswer;
}

const STARTERS = [
  "Why is Sarah behind on closing?",
  "What promises are overdue?",
  "Which renewals are at risk?",
  "Who are my overdue leads?",
  "Has the direct-close behavior been verified?",
];

export default function Copilot() {
  const { state } = useStore();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [ai, setAi] = useState<LiveAiStatus | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const ac = new AbortController(); fetchAiStatus(ac.signal).then((s) => s && setAi(s)); return () => ac.abort(); }, []);
  useEffect(() => { threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setInput("");
    // Multi-turn: thread the recent conversation so follow-ups keep context.
    const history: ChatTurn[] = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((m) => [...m, { role: "user", text: question }]);
    setBusy(true);
    const res = await askCompilerLive(question, history, "agy_cherchenko_demo", state.viewer.id);
    setBusy(false);
    if (!res) { setOffline(true); setMessages((m) => [...m, { role: "assistant", text: "The Copilot reads live records from the API. Start the backend (npm run dev in /server) to ask." }]); return; }
    setMessages((m) => [...m, { role: "assistant", text: res.answer, data: res }]);
  };

  // Free-by-design: a local Ollama model when attached, else the deterministic engine.
  const aiChip = ai?.enabled && ai.ready
    ? <Chip tone="mint" dot><Cpu size={11} /> Local model · {ai.chatModel}</Chip>
    : <Chip tone="slate"><Cpu size={11} /> Deterministic · offline</Chip>;

  const started = messages.length > 0;

  return (
    <div>
      <PageHeader
        kicker="Compiler Copilot · retrieval-augmented"
        title="Ask the Compiler."
        sub="A grounded assistant that answers only from your agency's own records — every claim cites the source it came from. It won't invent, and it won't give licensed advice."
        right={<div className="flex flex-wrap gap-2">{aiChip}<Chip tone="mint" dot><Sparkles size={11} /> RAG · grounded</Chip></div>}
      />

      {/* How it works — the honest RAG pipeline, three steps */}
      {!started && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Search, t: "Retrieve", d: "Searches your producers, promises, evidence, verification, leads & renewals." },
            { icon: Bot, t: "Ground", d: "Answers only from retrieved records — no invented facts, refuses when it has nothing." },
            { icon: ShieldCheck, t: "Cite", d: "Every claim links to the exact record. Tenant-scoped; never gives binding advice." },
          ].map((s) => (
            <Card key={s.t} className="p-4">
              <div className="flex items-center gap-2"><s.icon size={15} className="text-gold" /><span className="text-[13px] font-semibold text-white">{s.t}</span></div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-mist">{s.d}</p>
            </Card>
          ))}
        </motion.div>
      )}

      {/* Thread */}
      <Card className="flex h-[min(62vh,560px)] flex-col overflow-hidden p-0">
        <div ref={threadRef} className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
          {!started && (
            <div className="grid h-full place-items-center text-center">
              <div>
                <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-gold/25 to-amber/10 text-gold">
                  <Sparkles size={22} />
                </div>
                <p className="mt-4 font-display text-xl italic text-white">What do you want to know?</p>
                <p className="mt-1 text-[12.5px] text-mist">Pick a question, or type your own below.</p>
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              {m.role === "user" ? (
                <div className="max-w-[80%] rounded-2xl rounded-br-sm border border-gold/25 bg-gold/10 px-4 py-2.5 text-[13.5px] text-white">{m.text}</div>
              ) : (
                <div className="max-w-[86%]">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-gold to-amber text-ink"><Bot size={14} /></div>
                    <div className="min-w-0">
                      <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.04] px-4 py-3 text-[13.5px] leading-relaxed text-fog">{m.text}</div>

                      {m.data && m.data.citations.length > 0 && (
                        <div className="mt-2.5">
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <SectionLabel>Sources</SectionLabel>
                            <span className="text-[10px] text-mist">searched {m.data.retrievedCount} records · cited {m.data.citations.length} · {Math.round(m.data.confidence * 100)}% confidence · {m.data.method}</span>
                          </div>
                          <div className="grid gap-1.5">
                            {m.data.citations.map((c) => (
                              <Link key={c.n} to={c.route} className="glass glass-hover flex items-start gap-2.5 p-2.5">
                                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-gold/15 font-mono text-[10px] font-semibold text-gold-soft">{c.n}</span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate text-[12px] font-semibold text-white">{c.title}</span>
                                    <Chip tone="slate">{c.type}</Chip>
                                    <ArrowUpRight size={12} className="ml-auto shrink-0 text-mist" />
                                  </div>
                                  <p className="mt-0.5 flex items-start gap-1 text-[11px] leading-snug text-mist"><Quote size={9} className="mt-0.5 shrink-0 text-gold/60" />{c.snippet}</p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {m.data && m.data.citations.length === 0 && (
                        <div className="mt-2 text-[11px] text-mist">No matching records were retrieved — nothing invented.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ))}

          {busy && (
            <div className="flex items-center gap-2.5 text-mist">
              <div className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-gold to-amber text-ink"><Bot size={14} /></div>
              <div className="flex gap-1"><Dot /><Dot d={0.15} /><Dot d={0.3} /></div>
            </div>
          )}
        </div>

        {/* Suggested questions + input */}
        <div className="border-t border-white/8 bg-white/[0.02] px-5 py-4">
          <AnimatePresence initial={false}>
            {!offline && (
              <div className="mb-3 flex flex-wrap gap-2">
                {STARTERS.slice(0, started ? 3 : 5).map((s) => (
                  <button key={s} onClick={() => ask(s)} disabled={busy}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-fog transition-colors hover:border-gold/30 hover:text-white disabled:opacity-40">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </AnimatePresence>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a producer, promise, verification, lead, renewal…"
              className="flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2.5 text-[13.5px] text-white placeholder:text-mist/60 focus:border-gold/40 focus:outline-none"
            />
            <button type="submit" disabled={busy || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-gold to-amber px-4 py-2.5 text-[13px] font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-40">
              <Send size={14} /> Ask
            </button>
          </form>
        </div>
      </Card>

      <ComplianceNote>
        Answers are retrieved from and cited to {`this agency's`} own records (tenant-scoped). The Copilot never invents facts and
        surfaces review opportunities for licensed agents — it does not give binding insurance or financial advice. Retrieval and
        generation run on a free, self-hostable local model (Ollama — e.g. llama3.1 + nomic-embed-text) when attached, and fall back
        to a deterministic offline engine otherwise. No paid API, no keys.
      </ComplianceNote>
    </div>
  );
}

function Dot({ d = 0 }: { d?: number }) {
  return <motion.span className="size-1.5 rounded-full bg-gold" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d }} />;
}
