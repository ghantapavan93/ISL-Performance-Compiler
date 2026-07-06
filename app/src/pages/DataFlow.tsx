import { motion } from "framer-motion";
import { PhoneCall, Webhook, Cpu, GitBranch, Database, ShieldCheck, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { Card, Chip, PageHeader, SectionLabel, ComplianceNote } from "../components/ui";

// ─────────────────────────────────────────────────────────────────────────────
// How real data flows in — the honest architecture screen. Names the hard parts
// out loud: CallJoyna has no public API, the extractor is heuristic today and
// Claude tomorrow behind the same interface, and the reliability contract that
// makes it trustworthy. This answers "how does real data actually get in, and is
// the AI real?" — the questions a technical founder asks first.
// ─────────────────────────────────────────────────────────────────────────────

const stages = [
  { icon: PhoneCall, tone: "gold", title: "1 · CallJoyna captures the call", body: "CallJoyna already records, transcribes and scores every call — a numeric grade, the objections raised and how they were handled, “Golden Nuggets” coaching points, “Ask Joyna,” and per-call action items. It's invite-only with no public API, so we consume it, never rebuild it." },
  { icon: Webhook, tone: "blue", title: "2 · Ingestion adapter", body: "The transcript + score enter via a webhook / export adapter (given no public API), keyed by an idempotency key. Duplicate deliveries are parked; nothing is processed twice." },
  { icon: Cpu, tone: "blue", title: "3 · Extraction", body: "The call becomes structured, confidence-scored findings against the 6-Step Script — promises, execution-debt behaviors, retention risk, life events — each with its source quote." },
  { icon: GitBranch, tone: "mint", title: "4 · The loop", body: "Findings become capsule updates, promise-ledger entries, execution debt, ISL sprints and verification windows — every AI + human decision audited." },
  { icon: Database, tone: "slate", title: "5 · Back to the other three tools", body: "Outcomes reconcile against the Daily Stat Tracker; sprints link to SOP Vault videos and ISL Masterclasses; onboarding flows plug into the ISL platform. Four tools, one loop — we connect, we don't replace." },
];
const toneRing = { gold: "border-gold/30 bg-gold/10 text-gold-soft", blue: "border-blue/25 bg-blue/8 text-blue-soft", mint: "border-mint/25 bg-mint/8 text-mint", slate: "border-white/12 bg-white/[0.04] text-mist" };

const honesty = [
  { real: true, label: "PostgreSQL persistence (tenant-scoped, jsonb + normalized audit)", note: "Real Postgres via Docker — DB=postgres. Write-through on every mutation, hydrated on boot; state survives a restart. Falls back to in-memory for the offline demo." },
  { real: true, label: "Idempotent ingestion, retry/replay, append-only audit", note: "Built and tested — the reliability contract works today." },
  { real: true, label: "Extraction interface (analyzeTranscript)", note: "Live now with transparent heuristic rules — explainable, offline, and unit-tested." },
  { real: false, label: "Claude-backed extraction", note: "Swaps in behind the same interface: the ISL playbook as context + a JSON schema. One file changes; the loop is unchanged." },
  { real: false, label: "Real CallJoyna connection", note: "CallJoyna has no public API today — integration is a webhook/export/partner adapter. This is real engineering work, and it's the first thing we'd scope with you." },
  { real: false, label: "Compliance & security for real call data", note: "PII/financial data, recording-consent law, encryption and retention — required before any real client data flows. Named, not hidden." },
];

export default function DataFlow() {
  return (
    <div>
      <PageHeader
        kicker="How it connects · architecture"
        title="Where real data flows in — and where Claude slots in."
        sub="The hard parts named out loud. This isn't a black box: here's exactly how a real CallJoyna call becomes verified execution, what's built today, and what's honest, scoped, planned work."
        right={<Chip tone="slate">Straight about what's real</Chip>}
      />

      {/* Pipeline */}
      <div className="space-y-3">
        {stages.map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: Math.min(i * 0.06, 0.3), ease: [0.16, 1, 0.3, 1] }}
          >
            <Card className="flex items-start gap-4 p-5">
              <div className={`grid size-11 shrink-0 place-items-center rounded-2xl border ${toneRing[s.tone as keyof typeof toneRing]}`}>
                <s.icon size={19} />
              </div>
              <div className="flex-1">
                <div className="text-[14px] font-semibold text-white">{s.title}</div>
                <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-mist">{s.body}</p>
              </div>
              {i < stages.length - 1 && <ArrowRight size={16} className="mt-3 hidden shrink-0 text-mist/50 sm:block" />}
            </Card>
          </motion.div>
        ))}
      </div>

      {/* The four tools it ties together */}
      <div className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <GitBranch size={15} className="text-gold" />
          <SectionLabel>The four tools it ties together</SectionLabel>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: "CallJoyna", role: "Captures the conversation", detail: "Record · transcribe · score · Golden Nuggets · Ask Joyna", tone: "border-gold/25" },
            { name: "ISL Platform", role: "Teaches the behavior", detail: "One Call Close Masterclass · 6-Step Script · role-play", tone: "border-blue/25" },
            { name: "Daily Stat Tracker", role: "Shows the result", detail: "Premium, close rate, activity — the outcome ledger", tone: "border-mint/25" },
            { name: "SOP Video Vault", role: "Stores the process", detail: "The training a sprint assigns, linked not duplicated", tone: "border-white/12" },
          ].map((t) => (
            <div key={t.name} className={`glass ${t.tone} p-5`}>
              <div className="text-[14px] font-semibold text-white">{t.name}</div>
              <div className="mt-1 text-[12px] font-medium text-gold-soft/90">{t.role}</div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-mist">{t.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[12.5px] text-mist">
          The Performance Compiler is the fifth thing — the <span className="text-fog">connective layer</span> that
          carries context between the other four so nothing gets dropped, forgotten, or handled by memory alone.
        </p>
      </div>

      {/* The Claude swap, spelled out */}
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Cpu size={15} className="text-blue-soft" />
            <SectionLabel>The extraction interface — one seam, two engines</SectionLabel>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-mist">
            Everything downstream calls one function. Today it runs transparent linguistic rules — explainable and offline.
            Tomorrow the same call is backed by Claude with the ISL playbook as context and a strict JSON schema. The loop,
            the audit, the human approval — none of it changes.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-white/8 bg-ink/60 p-4 font-mono text-[11px] leading-relaxed text-fog">
{`// same seam, swap the engine
analyzeTranscript(transcript)
  // today  → heuristic rules   (offline, unit-tested)
  // next   → Claude + playbook (JSON-schema output)
  → { promises, findings,
      retentionRisks, lifeEvents,
      preference, confidence }`}
          </pre>
        </Card>

        {/* Honesty ledger */}
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-gold" />
            <SectionLabel>What's real today vs. honest, scoped work</SectionLabel>
          </div>
          <div className="mt-3 space-y-2.5">
            {honesty.map((h) => (
              <div key={h.label} className="flex items-start gap-2.5 rounded-lg border border-white/6 px-3 py-2.5">
                {h.real
                  ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-mint" />
                  : <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber" />}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-medium text-fog">{h.label}</span>
                    <Chip tone={h.real ? "mint" : "amber"}>{h.real ? "Built" : "Planned"}</Chip>
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-mist">{h.note}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ComplianceNote>
        This screen exists because a technical founder should never have to guess what's real. The connective layer is built
        and tested; the CallJoyna integration, the Claude swap, and the compliance work are named as the real engineering
        ahead — the unglamorous 80% we'd scope together, not paper over.
      </ComplianceNote>
    </div>
  );
}
