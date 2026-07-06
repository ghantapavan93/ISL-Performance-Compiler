import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Wand2, Handshake, Radar, ShieldAlert, HeartPulse, MessageSquare } from "lucide-react";
import { gql, health } from "../lib/api";
import { Card, Chip, SectionLabel, Button } from "./ui";

// ─────────────────────────────────────────────────────────────────────────────
// TranscriptLab — paste any real call transcript, watch the live AI extractor
// pull out promises, execution-debt findings, retention risk, life events, and
// communication preference — each with a confidence score and the source quote.
// Proves the backend works on NEW data, not just the seeded story.
// ─────────────────────────────────────────────────────────────────────────────

const SAMPLES: Record<string, { label: string; text: string }> = {
  bundle: {
    label: "The 4 PM bundle call",
    text: "Okay, so with everything together that comes out to about 240 a month for the full Home and Auto bundle. I'll send that over and you can take a look when you get a chance. I know you've been through a couple long calls already — I'll email the final comparison by 4 pm today, I promise. And honestly, just text me, I'm tired of these long phone calls.",
  },
  retention: {
    label: "Retention risk call",
    text: "My renewal went up again this year and I'm pretty frustrated. Another company quoted me lower last week. Honestly I might cancel if we can't do something. No one from your office got back to me last time either.",
  },
  life: {
    label: "Life-event call",
    text: "A lot's changed this year — we just bought a new house, and my son just got his license so he's a new driver now. We're also expecting a new baby in the spring. Oh, and I started a new business on the side.",
  },
  close: {
    label: "Strong direct close",
    text: "So that's where the premium lands. Would you like to move forward with the bundle today? I can take the first payment now, or let's lock this in and I'll send the e-sign link while we're on the phone.",
  },
};

const bar = (v: number) => {
  const tone = v >= 0.9 ? "bg-mint" : v >= 0.8 ? "bg-blue" : "bg-amber";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${Math.round(v * 100)}%` }} />
      </span>
      <span className="font-mono text-[10px] text-fog">{Math.round(v * 100)}%</span>
    </span>
  );
};

type ScoreStep = { key: string; name: string; weight: number; state: string; score: number; evidence: string | null };
type Extraction = {
  method: string; summary: string; signalCount: number;
  callGrade: number; scorecard: { grade: number; steps: ScoreStep[] };
  promises: { text: string; dueAt: string; confidence: number; sourceQuote: string }[];
  findings: { direction: string; missingElement?: string; confidence: number; sourceQuote: string }[];
  retentionRisks: { label: string; confidence: number; sourceQuote: string }[];
  lifeEvents: { type: string; opportunity: string; confidence: number }[];
  preference: { channel: string; note: string } | null;
};

const INGEST = `mutation($tx:String!,$id:String!,$key:String!){
  ingestCallJoynaEvent(input:{eventType:"calljoyna.call.analyzed",eventId:$id,idempotencyKey:$key,clientName:"Lab Caller",producerName:"Sarah",transcript:$tx}){
    status extraction{ method summary signalCount callGrade scorecard{ grade steps{ key name weight state score evidence } }
      promises{ text dueAt confidence sourceQuote }
      findings{ direction missingElement confidence sourceQuote }
      retentionRisks{ label confidence sourceQuote }
      lifeEvents{ type opportunity confidence }
      preference{ channel note } } } }`;

export default function TranscriptLab() {
  const [live, setLive] = useState<boolean | null>(null);
  const [text, setText] = useState(SAMPLES.bundle.text);
  const [busy, setBusy] = useState(false);
  const [ex, setEx] = useState<Extraction | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { health().then((h) => setLive(h.ok)); }, []);

  const analyze = async () => {
    setBusy(true); setErr(null);
    const id = `evt_lab_${Math.random().toString(36).slice(2, 9)}`;
    const r = await gql<{ ingestCallJoynaEvent: { extraction: Extraction } }>(INGEST, { tx: text, id, key: `${id}:lab` });
    if (r.errors) setErr(r.errors[0].message);
    else setEx(r.data?.ingestCallJoynaEvent?.extraction ?? null);
    setBusy(false);
  };

  return (
    <Card className="overflow-hidden border-blue/20 p-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 bg-white/[0.03] px-5 py-3.5">
        <Sparkles size={15} className="text-blue-soft" />
        <SectionLabel>Transcript Lab · live AI extraction</SectionLabel>
        {live === false && <Chip tone="slate">backend offline · run <span className="font-mono">npm run dev</span> in /server</Chip>}
        {live && <Chip tone="mint" dot>extractor online</Chip>}
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        {/* Input */}
        <div className="border-b border-white/8 p-5 lg:border-b-0 lg:border-r">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {Object.entries(SAMPLES).map(([k, s]) => (
              <button key={k} onClick={() => { setText(s.text); setEx(null); }}
                className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-mist transition-colors hover:border-white/25 hover:text-fog">
                {s.label}
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder="Paste any call transcript…"
            className="w-full resize-none rounded-xl border border-white/12 bg-ink/60 p-3.5 text-[13px] leading-relaxed text-fog placeholder:text-mist/50 focus:border-blue/50 focus:outline-none"
          />
          <div className="mt-3 flex items-center gap-3">
            <Button variant="primary" disabled={!live || busy || !text.trim()} onClick={analyze}>
              <span className="inline-flex items-center gap-1.5"><Wand2 size={13} /> {busy ? "Analyzing…" : "Analyze with AI"}</span>
            </Button>
            <span className="text-[11px] text-mist">Runs the real extractor on the server. Try editing the text.</span>
          </div>
          {err && <p className="mt-2 text-[12px] text-rose">{err}</p>}
        </div>

        {/* Output */}
        <div className="min-h-[280px] p-5">
          <AnimatePresence initial={false}>
            {!ex ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full place-items-center text-center">
                <div>
                  <div className="text-[13px] font-medium text-fog">The AI's findings appear here</div>
                  <div className="mt-1 max-w-xs text-[12px] leading-relaxed text-mist">Promises, execution-debt behaviors, retention risk, life events and preference — with confidence and the source quote.</div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-medium text-white">{ex.summary}</span>
                  <Chip tone="blue">{ex.signalCount} signals</Chip>
                </div>
                <div className="text-[10px] text-mist/70">
                  Scored by <span className="font-mono text-mist">{ex.method}</span> — transparent linguistic rules, swappable for an LLM behind the same interface. Scores are heuristic, not model calibration.
                </div>

                {/* The 6-Step One Call Close scorecard — grades the whole call */}
                {ex.scorecard && <Scorecard grade={ex.callGrade} steps={ex.scorecard.steps} />}

                {ex.promises.map((p, i) => (
                  <Row key={`p${i}`} icon={Handshake} tone="gold" title={`Promise · due ${p.dueAt}`} quote={p.sourceQuote} conf={p.confidence}>{p.text}</Row>
                ))}
                {ex.findings.map((f, i) => (
                  <Row key={`f${i}`} icon={Radar} tone={f.direction === "GAP" ? "rose" : "mint"}
                    title={f.direction === "GAP" ? `Execution debt · ${f.missingElement}` : "Direct close verified"} quote={f.sourceQuote} conf={f.confidence}>
                    {f.direction === "GAP" ? "Vague follow-up — no ask, no owner, no deadline" : "Producer asked for the sale"}
                  </Row>
                ))}
                {ex.retentionRisks.map((r, i) => (
                  <Row key={`r${i}`} icon={ShieldAlert} tone="rose" title="Retention risk" quote={r.sourceQuote} conf={r.confidence}>{r.label}</Row>
                ))}
                {ex.lifeEvents.map((l, i) => (
                  <Row key={`l${i}`} icon={HeartPulse} tone="blue" title={`Life event · ${l.type}`} conf={l.confidence}>{l.opportunity} — review opportunity for a licensed agent</Row>
                ))}
                {ex.preference && (
                  <Row icon={MessageSquare} tone="blue" title="Communication preference">{ex.preference.channel} · {ex.preference.note}</Row>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Card>
  );
}

// The 6-Step One Call Close scorecard — every step graded, like CallJoyna.
function Scorecard({ grade, steps }: { grade: number; steps: ScoreStep[] }) {
  const gradeTone = grade >= 75 ? "text-mint" : grade >= 50 ? "text-gold-soft" : "text-rose";
  const stateTone: Record<string, string> = { PRESENT: "bg-mint", PARTIAL: "bg-amber", MISSING: "bg-white/15" };
  const stateChip: Record<string, "mint" | "amber" | "slate"> = { PRESENT: "mint", PARTIAL: "amber", MISSING: "slate" };
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-blue/20 bg-blue/[0.03] p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-fog">6-Step One Call Close · call grade</span>
        <span className={`font-mono text-2xl font-semibold ${gradeTone}`}>{grade}<span className="text-[13px] text-mist">/100</span></span>
      </div>
      <div className="mt-3 space-y-1.5">
        {steps.map((s) => (
          <div key={s.key} className="flex items-center gap-2.5">
            <span className="w-36 shrink-0 text-[11px] text-fog">{s.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
              <motion.div className={`h-full rounded-full ${stateTone[s.state]}`} initial={{ width: 0 }} animate={{ width: `${(s.score / s.weight) * 100}%` }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            <span className="w-16 shrink-0 text-right"><Chip tone={stateChip[s.state]}>{s.state.toLowerCase()}</Chip></span>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-[10px] leading-relaxed text-mist/70">
        Every call graded against the full framework — the missing steps are exactly where the coaching sprint goes.
      </p>
    </motion.div>
  );
}

function Row({ icon: Icon, tone, title, quote, conf, children }: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone: "gold" | "rose" | "mint" | "blue"; title: string; quote?: string; conf?: number; children: React.ReactNode;
}) {
  const ic = { gold: "text-gold-soft", rose: "text-rose", mint: "text-mint", blue: "text-blue-soft" }[tone];
  return (
    <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
      <div className="flex items-center gap-2">
        <Icon size={13} className={ic} />
        <span className="text-[11px] font-semibold uppercase tracking-wide text-fog">{title}</span>
        {conf !== undefined && <span className="ml-auto">{bar(conf)}</span>}
      </div>
      <div className="mt-1.5 text-[13px] text-white">{children}</div>
      {quote && <div className="mt-1 text-[11.5px] italic leading-relaxed text-mist">{quote}</div>}
    </motion.div>
  );
}
