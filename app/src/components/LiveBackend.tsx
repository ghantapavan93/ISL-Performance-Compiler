import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Radio, Zap, Copy, RefreshCw, Database } from "lucide-react";
import { health, sendCallJoynaEvent, gql, API_URL } from "../lib/api";
import { Card, Chip, SectionLabel, Button } from "./ui";

// ─────────────────────────────────────────────────────────────────────────────
// LiveBackend — connects the Ops Console to the real GraphQL/webhook server
// when it's running (npm run dev in /server). Probes health, then lets you fire
// real CallJoyna events at the live webhook and see idempotency in action.
// ─────────────────────────────────────────────────────────────────────────────

type Line = { t: string; kind: "info" | "ok" | "warn" | "err" };

export default function LiveBackend() {
  const [live, setLive] = useState<boolean | null>(null);
  const [storage, setStorage] = useState<string | null>(null);
  const [log, setLog] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);

  const probe = async () => {
    const h = await health();
    setLive(h.ok);
    if (h.ok) {
      const r = await gql<{ dataMode: { storage: string } }>(`{ dataMode{ storage } }`);
      setStorage(r.data?.dataMode?.storage ?? null);
    }
  };
  useEffect(() => {
    probe();
    const id = setInterval(probe, 8000);
    return () => clearInterval(id);
  }, []);

  const push = (t: string, kind: Line["kind"]) => setLog((l) => [{ t, kind }, ...l].slice(0, 8));

  const fire = async (mode: "fresh" | "dup" | "fail") => {
    setBusy(true);
    const eventId =
      mode === "dup" ? "evt_cj_live_dup" : `evt_cj_live_${Math.random().toString(36).slice(2, 7)}`;
    const r = await sendCallJoynaEvent({
      eventId,
      idempotencyKey: `${eventId}:capsule`,
      forceFail: mode === "fail",
    });
    if (!r) push("Request failed — is the server running on :4000?", "err");
    else {
      const kind = r.status === "SUCCEEDED" ? "ok" : r.status === "DUPLICATE_SKIPPED" ? "warn" : r.status === "FAILED" ? "err" : "info";
      push(`${r.status} · ${r.jobId ?? "no job"} · ${r.attempts} attempt(s) — ${r.note}`, kind);
    }
    setBusy(false);
  };

  const kindCls = { info: "text-blue-soft", ok: "text-mint", warn: "text-amber", err: "text-rose" };

  return (
    <Card className={`p-5 ${live ? "border-mint/25" : "border-white/10"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Radio size={15} className={live ? "text-mint" : "text-mist"} />
        <SectionLabel>Live backend</SectionLabel>
        {live === null ? (
          <Chip tone="slate">probing…</Chip>
        ) : live ? (
          <>
            <Chip tone="mint" dot>connected · {API_URL}</Chip>
            {storage && (
              <Chip tone={storage === "postgres" ? "blue" : "slate"}>
                <Database size={11} /> {storage === "postgres" ? "PostgreSQL" : "in-memory"}
              </Chip>
            )}
          </>
        ) : (
          <Chip tone="slate">offline · run <span className="font-mono">npm run dev</span> in /server</Chip>
        )}
        <button onClick={probe} className="ml-auto rounded-lg border border-white/10 p-1.5 text-mist hover:text-fog" title="Re-probe">
          <RefreshCw size={13} />
        </button>
      </div>

      <p className="mt-3 text-[12.5px] leading-relaxed text-mist">
        This panel talks to the real Node + GraphQL server — same schema, tenant scoping, RBAC, and the
        idempotent job engine. Fire real CallJoyna webhook events and watch how the backend responds.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="gold" disabled={!live || busy} onClick={() => fire("fresh")}>
          <span className="inline-flex items-center gap-1.5"><Zap size={13} /> Fire fresh event</span>
        </Button>
        <Button variant="ghost" disabled={!live || busy} onClick={() => fire("dup")}>
          <span className="inline-flex items-center gap-1.5"><Copy size={13} /> Send duplicate (same id)</span>
        </Button>
        <Button variant="danger" disabled={!live || busy} onClick={() => fire("fail")}>
          Force timeout → retry → FAIL
        </Button>
      </div>

      <AnimatePresence>
        {log.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 space-y-1.5 overflow-hidden rounded-xl bg-ink/60 p-3 font-mono text-[11px]">
            {log.map((l, i) => (
              <div key={i} className={kindCls[l.kind]}>
                <span className="text-mist/50">›</span> {l.t}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
