import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Mail, MessageSquare, Phone, FileText, AlertTriangle, ArrowRight,
  ShieldAlert, Sparkles, CheckCircle2, Wifi,
} from "lucide-react";
import { clients } from "../lib/seed";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ConfidenceMeter, ComplianceNote, Avatar } from "../components/ui";
import { fetchClient, type LiveClient } from "../lib/api";

const channelIcon = { EMAIL: Mail, TEXT: MessageSquare, CALL: Phone };

export default function ClientCapsule() {
  const { id } = useParams();
  const { state } = useStore();
  const seedClient = clients.find((c) => c.id === id) ?? clients[0];
  const [live, setLive] = useState<LiveClient | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    setLive(null);
    fetchClient(seedClient.id, ac.signal).then((c) => c && setLive(c));
    return () => ac.abort();
  }, [seedClient.id]);

  // Overlay the live capsule (backend) onto the seed (which carries the photo).
  const client = live
    ? { ...seedClient, stage: live.stage as typeof seedClient.stage, productInterest: live.productInterest, reasonForContact: live.reasonForContact ?? "",
        preference: { channel: live.preferenceChannel as "EMAIL" | "TEXT" | "CALL", note: live.preferenceNote ?? "" },
        emotionalState: live.emotionalState ?? "", currentConcern: live.currentConcern ?? "",
        documents: live.documents, openQuestions: live.openQuestions,
        nextBestAction: live.nextBestAction ?? "", handoffWarning: live.handoffWarning ?? "",
        continuityRisk: live.continuityRisk, riskReason: live.riskReason ?? undefined,
        journey: live.journey.map((j) => ({ ...j, detail: j.detail ?? "", at: j.at ?? "", state: j.state as "done" | "current" | "next" })),
        lastSummary: { ...live.lastSummary!, extractedBy: (live.lastSummary?.extractedBy ?? "AI") as "AI" | "HUMAN", confidence: live.lastSummary?.confidence ?? 0, approvedBy: live.lastSummary?.approvedBy ?? undefined } }
    : seedClient;

  const ChannelIcon = channelIcon[client.preference.channel];
  const clientPromises = live
    ? live.promises.map((p) => ({ id: p.id, text: p.text, status: p.status, dueLabel: p.dueAt, ownerName: p.ownerName, clientId: seedClient.id }))
    : state.promises.filter((p) => p.clientId === client.id);

  return (
    <div>
      <PageHeader
        kicker="Client Continuity Capsule"
        title={client.name}
        sub="Everything the next person needs so the client never has to start over. A CRM note says “client wants quote.” The capsule says what she already explained, what was promised, and what not to repeat."
        right={
          <div className="flex items-center gap-2">
            {live ? <Chip tone="mint" dot><Wifi size={11} /> Live</Chip> : <Chip tone="slate">Seeded</Chip>}
            {clients.map((c) => (
              <Link key={c.id} to={`/clients/${c.id}`}>
                <Chip tone={c.id === client.id ? "gold" : "slate"}>{c.name.split(" ")[0]}</Chip>
              </Link>
            ))}
          </div>
        }
      />

      {/* Handoff warning — the hero of this screen */}
      <motion.div
        initial={{ opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="relative overflow-hidden border-gold/25 p-5">
          <div className="absolute inset-0 bg-gradient-to-r from-gold/[0.07] to-transparent" />
          <div className="relative flex items-start gap-4">
            {client.photo && (
              <img
                src={client.photo}
                alt={client.name}
                className="photo-dark size-12 shrink-0 rounded-full object-cover ring-2 ring-gold/40"
              />
            )}
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-gold" />
              <div>
                <SectionLabel className="text-gold-soft!">Handoff warning</SectionLabel>
                <p className="mt-1 text-[15px] font-medium leading-relaxed text-white">{client.handoffWarning}</p>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {/* Snapshot */}
          <Card className="p-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <SectionLabel>Stage</SectionLabel>
                <div className="mt-1.5"><StatusChip status={client.stage} /></div>
              </div>
              <div>
                <SectionLabel>Communication preference</SectionLabel>
                <div className="mt-1.5 flex items-center gap-2 text-[13px] text-fog">
                  <ChannelIcon size={14} className="text-blue-soft" />
                  {client.preference.note}
                </div>
              </div>
              <div>
                <SectionLabel>Products discussed</SectionLabel>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {client.productInterest.map((p) => <Chip key={p} tone="blue">{p}</Chip>)}
                </div>
              </div>
              <div>
                <SectionLabel>Reason for contact</SectionLabel>
                <p className="mt-1.5 text-[13px] leading-relaxed text-fog">{client.reasonForContact}</p>
              </div>
              <div>
                <SectionLabel>Emotional state</SectionLabel>
                <p className="mt-1.5 text-[13px] leading-relaxed text-fog">{client.emotionalState}</p>
              </div>
              <div>
                <SectionLabel>Current concern</SectionLabel>
                <p className="mt-1.5 text-[13px] leading-relaxed text-amber">{client.currentConcern}</p>
              </div>
            </div>
          </Card>

          {/* Previous conversation */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <SectionLabel>Previous conversation — CallJoyna summary, human approved</SectionLabel>
              <span className="text-[11px] text-mist">{client.lastSummary.at}</span>
            </div>
            <div className="mt-3 flex items-start gap-3">
              <Avatar
                initials={client.lastSummary.producerName.slice(0, 2).toUpperCase()}
                i={1}
                src={client.lastSummary.producerName === "Sarah" ? "/img/people/sarah.jpg" : client.lastSummary.producerName === "Marcus" ? "/img/people/marcus.jpg" : undefined}
              />
              <div className="flex-1">
                <p className="text-[13.5px] leading-relaxed text-fog">{client.lastSummary.summary}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <ConfidenceMeter value={client.lastSummary.confidence} />
                  {client.lastSummary.approvedBy ? (
                    <Chip tone="mint"><CheckCircle2 size={11} /> Approved by {client.lastSummary.approvedBy}</Chip>
                  ) : (
                    <Chip tone="amber">Awaiting human approval</Chip>
                  )}
                  <span className="font-mono text-[10px] text-mist">{client.lastSummary.callId}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Journey */}
          <Card className="p-5">
            <SectionLabel>Client journey</SectionLabel>
            <ol className="relative mt-4 space-y-5 border-l border-white/10 pl-5">
              {client.journey.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.45 }}
                  className="relative"
                >
                  <span className={`absolute -left-[26.5px] top-1 size-3 rounded-full border-2 ${
                    s.state === "done" ? "border-mint bg-mint/30"
                    : s.state === "current" ? "border-gold bg-gold/40 shadow-glow-gold"
                    : "border-white/20 bg-ink-3"
                  }`} />
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className={`text-[13px] font-medium ${s.state === "current" ? "text-gold-soft" : "text-white"}`}>{s.label}</span>
                    <span className="text-[11px] text-mist">{s.at}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-mist">{s.detail}</p>
                </motion.li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          {/* Next best action */}
          <Card className="border-blue/25 p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-blue-soft" />
              <SectionLabel>Next best action</SectionLabel>
            </div>
            <p className="mt-2 text-[14px] font-medium leading-relaxed text-white">{client.nextBestAction}</p>
            <p className="mt-2 text-[11px] text-mist">Suggested review opportunity for a licensed agent — nothing is sent automatically.</p>
          </Card>

          {/* Promises */}
          <Card className="p-5">
            <SectionLabel>Promises to this client</SectionLabel>
            <div className="mt-3 space-y-3">
              {clientPromises.length === 0 && <p className="text-[12px] text-mist">No open promises.</p>}
              {clientPromises.map((p) => (
                <Link key={p.id} to="/promises" className="block rounded-xl border border-white/8 p-3 transition-colors hover:border-white/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-fog">{p.text}</span>
                    <StatusChip status={p.status} />
                  </div>
                  <div className="mt-1.5 text-[11px] text-mist">{p.dueLabel} · owner {p.ownerName}</div>
                </Link>
              ))}
            </div>
          </Card>

          {/* Documents */}
          <Card className="p-5">
            <SectionLabel>Documents</SectionLabel>
            <div className="mt-3 space-y-2.5">
              {client.documents.length === 0 && <p className="text-[12px] text-mist">No documents uploaded.</p>}
              {client.documents.map((d) => (
                <div key={d.name} className="flex items-center gap-2.5 text-[12.5px] text-fog">
                  <FileText size={13} className="shrink-0 text-mist" />
                  <span className="truncate">{d.name}</span>
                  <span className="ml-auto shrink-0 text-[10px] text-mist">{d.uploadedAt}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Open questions */}
          <Card className="p-5">
            <SectionLabel>Open questions</SectionLabel>
            <ul className="mt-3 space-y-2.5">
              {client.openQuestions.map((q) => (
                <li key={q} className="flex gap-2 text-[12.5px] leading-relaxed text-fog">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber" />
                  {q}
                </li>
              ))}
            </ul>
          </Card>

          <Link to="/promises" className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3 text-[13px] text-blue-soft transition-colors hover:border-white/25 hover:text-white">
            Open Promise Ledger <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <ComplianceNote>
        Capsule context is extracted by AI from CallJoyna-style events with confidence scores, then approved or corrected by a human.
        Umbrella interest is surfaced as a <span className="text-fog">review opportunity for a licensed agent</span> — never as coverage advice.
      </ComplianceNote>
    </div>
  );
}
