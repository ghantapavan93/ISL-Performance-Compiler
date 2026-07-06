import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { PlayCircle, BookOpen, Mic, ShieldCheck, ArrowRight, CheckCircle2, Fingerprint, Wifi } from "lucide-react";
import { useStore } from "../state/store";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, Button, ComplianceNote, Avatar } from "../components/ui";
import { health, startSprintLive } from "../lib/api";

const assetIcon = { ISL_MASTERCLASS: PlayCircle, SOP_VAULT: BookOpen, ROLE_PLAY: Mic };
const assetLabel = { ISL_MASTERCLASS: "ISL Masterclass", SOP_VAULT: "SOP Vault", ROLE_PLAY: "Role-play" };

export default function SprintBuilder() {
  const { id } = useParams();
  const { state, dispatch } = useStore();
  const [live, setLive] = useState(false);
  useEffect(() => { const ac = new AbortController(); health(ac.signal).then((h) => setLive(h.ok)); return () => ac.abort(); }, []);
  const sprint = state.sprints.find((s) => s.id === id) ?? state.sprints[0];
  const isPending = sprint.status === "PENDING_APPROVAL";

  // Approve: fire the real idempotent mutation on the backend (audited there) and
  // reflect it locally so the UI updates too.
  const approve = () => {
    if (live) startSprintLive("debt_sarah_close", sprint.idempotencyKey);
    dispatch({ type: "APPROVE_SPRINT", sprintId: sprint.id });
  };

  return (
    <div>
      <PageHeader
        kicker="ISL Sprint Builder"
        title={sprint.name}
        sub="A producer can watch a lesson — the manager still needs to know it was applied. A sprint turns execution debt into training, role-play, and a verification window with a success threshold."
        right={
          <div className="flex items-center gap-2">
            {live && <Chip tone="mint" dot><Wifi size={11} /> Syncs to API</Chip>}
            <StatusChip status={sprint.status} dot={sprint.status === "ACTIVE"} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          {/* Issue */}
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar initials="SA" src="/img/people/sarah.jpg" />
              <div>
                <div className="text-[14px] font-semibold text-white">{sprint.producerName} · Personal Lines Producer</div>
                <div className="text-[11px] text-mist">Playbook: Direct Close After Cost Presentation {sprint.playbookVersion}</div>
              </div>
            </div>
            <SectionLabel className="mt-5">Issue — from approved evidence</SectionLabel>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-fog">{sprint.issue}</p>
            <Link to="/evidence/debt_sarah_close" className="mt-2 inline-flex items-center gap-1 text-[12px] text-blue-soft hover:text-white">
              View the 5 evidence spans <ArrowRight size={12} />
            </Link>
          </Card>

          {/* Training assets */}
          <Card className="p-5">
            <SectionLabel>Assigned training — linked, not duplicated</SectionLabel>
            <div className="mt-3 space-y-2.5">
              {sprint.trainingAssets.map((a) => {
                const Icon = assetIcon[a.source];
                return (
                  <div key={a.id} className="flex items-center gap-3 rounded-xl border border-white/8 px-4 py-3">
                    <Icon size={16} className="shrink-0 text-blue-soft" />
                    <div className="flex-1">
                      <div className="text-[13px] font-medium text-white">{a.title}</div>
                      <div className="text-[11px] text-mist">{assetLabel[a.source]}</div>
                    </div>
                    <Chip tone="slate">{a.duration}</Chip>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Role play */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Mic size={14} className="text-gold" />
              <SectionLabel>Daily role-play prompt</SectionLabel>
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-fog">{sprint.rolePlayPrompt}</p>
            <p className="mt-2 text-[11px] text-mist">Fits the agency's existing Daily Role-Play ritual — 15 minutes, partner-led.</p>
          </Card>
        </div>

        {/* Approval rail */}
        <div className="space-y-5">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card className={`p-5 ${isPending ? "border-amber/30" : "border-mint/30"}`}>
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className={isPending ? "text-amber" : "text-mint"} />
                <SectionLabel>Verification plan</SectionLabel>
              </div>
              <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-white">{sprint.successThreshold}</p>
              <p className="mt-2 text-[12px] leading-relaxed text-mist">
                Only comparable calls count. Non-quote calls are excluded from the window automatically, with reasons logged.
              </p>

              <div className="mt-5 border-t border-white/8 pt-4">
                {isPending ? (
                  <>
                    <Button variant="gold" className="w-full py-2.5" onClick={approve}>
                      Approve Direct Close Sprint
                    </Button>
                    <p className="mt-2.5 text-center text-[11px] text-mist">
                      Manager approval required — recorded as a human decision in the audit trail.
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-mint">
                      <CheckCircle2 size={15} /> Approved by {sprint.approvedBy} · {sprint.approvedAt}
                    </div>
                    <Link
                      to={`/verification/${sprint.verificationWindowId}`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-blue-soft"
                    >
                      Open Verification Window <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Fingerprint size={14} className="text-mist" />
              <SectionLabel>Idempotency</SectionLabel>
            </div>
            <p className="mt-2 break-all font-mono text-[11px] leading-relaxed text-fog">{sprint.idempotencyKey}</p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-mist">
              Sprint creation is keyed to the source event + behavior + producer. If the CallJoyna event is redelivered or
              replayed, this sprint is reused — never duplicated. See it proven in the Ops Console.
            </p>
          </Card>
        </div>
      </div>

      <ComplianceNote>
        Sprints coach behavior; they never gate compensation or trigger discipline automatically.
        Training assets link to ISL Masterclasses and the SOP Vault — the compiler does not host or replace them.
      </ComplianceNote>
    </div>
  );
}
