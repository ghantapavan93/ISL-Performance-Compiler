import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitBranch, Building2, CheckCircle2, XCircle, Layers, Wifi, GitCommit } from "lucide-react";
import { playbooks as seedPlaybooks } from "../lib/seed";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ComplianceNote, Button } from "../components/ui";
import { fetchPlaybooks, publishPlaybookLive, type LivePlaybook } from "../lib/api";

export default function PlaybookCompiler() {
  const [live, setLive] = useState<LivePlaybook[] | null>(null);
  const [selectedId, setSelectedId] = useState(seedPlaybooks[0].id);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState<string | null>(null);

  const load = () => { const ac = new AbortController(); fetchPlaybooks(ac.signal).then((p) => p && setLive(p)); };
  useEffect(load, []);

  const playbooks = live ?? seedPlaybooks;
  const pb = playbooks.find((p) => p.id === selectedId) ?? playbooks[0];

  // Publish the next patch version through the real API (owner-only on the server).
  const publish = async () => {
    if (!live) return;
    setPublishing(true); setPublishMsg(null);
    const parts = pb.currentVersion.replace(/^v/, "").split(".");
    const next = `v${parts[0]}.${(parseInt(parts[1] || "0", 10) + 1)}`;
    const r = await publishPlaybookLive(pb.id, next, "Published from the Playbook Compiler UI.");
    setPublishMsg(r.ok ? `Published ${next} — prior version deprecated.` : r.error ?? "Publish failed");
    if (r.ok) load();
    setPublishing(false);
  };

  return (
    <div>
      <PageHeader
        kicker="Playbook Compiler"
        title="ISL knowledge, compiled into versioned software behavior"
        sub="A masterclass teaches a behavior once. A compiled playbook defines it precisely — expected behavior, failure phrases, success phrases, verification rule — versions it, and deploys it to agencies."
        right={
          <div className="flex items-center gap-2">
            {live ? <Chip tone="mint" dot><Wifi size={11} /> Live from API</Chip> : <Chip tone="slate">Seeded</Chip>}
            <Chip tone="gold"><Layers size={11} /> {playbooks.length} playbooks</Chip>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* List */}
        <div className="space-y-3">
          {playbooks.map((p) => (
            <button key={p.id} onClick={() => setSelectedId(p.id)} className="w-full text-left">
              <Card hover className={`p-4 ${p.id === selectedId ? "border-gold/40" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-white">{p.name}</span>
                  <Chip tone="slate">{p.currentVersion}</Chip>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-mist">
                  <Chip tone="blue">{p.category}</Chip>
                  <span className="flex items-center gap-1"><Building2 size={11} /> {p.deployedAgencies} agencies</span>
                </div>
              </Card>
            </button>
          ))}
        </div>

        {/* Detail */}
        <AnimatePresence mode="wait">
          <motion.div
            key={pb.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xl font-semibold text-white">{pb.name}</div>
                  <div className="mt-1 text-[12px] text-mist">
                    {pb.role} · {pb.callType} · {pb.products.join(", ")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Chip tone="gold">{pb.currentVersion}</Chip>
                  {pb.managerApprovalRequired && <Chip tone="amber">Manager approval required</Chip>}
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-white/[0.03] p-4">
                <SectionLabel>Expected behavior</SectionLabel>
                <p className="mt-1.5 text-[14px] leading-relaxed text-fog">{pb.expectedBehavior}</p>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-rose/15 bg-rose/[0.04] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose">
                    <XCircle size={12} /> Failure examples
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {pb.failureExamples.map((f) => (
                      <li key={f} className="text-[13px] italic text-fog">{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-mint/15 bg-mint/[0.04] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-mint">
                    <CheckCircle2 size={12} /> Success examples
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {pb.successExamples.map((s) => (
                      <li key={s} className="text-[13px] italic text-fog">{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <SectionLabel>Verification rule</SectionLabel>
                  <p className="mt-1.5 text-[13px] text-fog">{pb.verificationRule}</p>
                </div>
                <div>
                  <SectionLabel>Related ISL training</SectionLabel>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {pb.relatedTraining.map((t) => <Chip key={t} tone="blue">{t}</Chip>)}
                  </div>
                </div>
              </div>
            </Card>

            {/* Version history */}
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <GitBranch size={14} className="text-blue-soft" />
                <SectionLabel>Version history</SectionLabel>
              </div>
              <ol className="relative mt-4 space-y-4 border-l border-white/10 pl-5">
                {pb.versions.map((v) => (
                  <li key={v.version} className="relative">
                    <span className={`absolute -left-[26px] top-1 size-2.5 rounded-full ${v.status === "PUBLISHED" ? "bg-mint" : "bg-white/25"}`} />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold text-white">{v.version}</span>
                      <StatusChip status={v.status} />
                      <span className="text-[11px] text-mist">{v.publishedAt} · {v.author}</span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-mist">{v.changelog}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
                <span className="text-[12px] text-mist">
                  Deployed to <span className="font-mono text-fog">{pb.deployedAgencies}</span> ISL agencies · findings always cite the version they were scored against
                </span>
                {live ? (
                  <Button variant="gold" disabled={publishing} onClick={publish}>
                    <span className="inline-flex items-center gap-1.5"><GitCommit size={13} /> {publishing ? "Publishing…" : "Publish next version"}</span>
                  </Button>
                ) : (
                  <Chip tone="mint" dot>Deployable</Chip>
                )}
              </div>
              {publishMsg && <p className="mt-2 text-[12px] text-mint">{publishMsg}</p>}
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      <ComplianceNote>
        Playbooks define observable call behaviors — never coverage recommendations. Agencies can pin versions;
        upgrades re-baseline verification windows so producers are never scored against rules they weren't coached on.
      </ComplianceNote>
    </div>
  );
}
