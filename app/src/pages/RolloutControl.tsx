import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Building2, ToggleLeft, ToggleRight, Plug, Telescope, ArrowRight } from "lucide-react";
import { agency, rolloutSteps, featureFlags, integrations } from "../lib/seed";
import { Card, Chip, StatusChip, PageHeader, SectionLabel, ComplianceNote } from "../components/ui";

export default function RolloutControl() {
  return (
    <div>
      <PageHeader
        kicker="Agency Rollout Control"
        title="One agency's system, packaged for every agency"
        sub="The Bootcamp thesis is systems and owner independence. This is how a new ISL agency activates the compiler: profile, products, roles, playbook package, integrations, pilot — with feature flags and version pinning per tenant."
        right={<Chip tone="gold"><Building2 size={11} /> {agency.name} · {agency.plan}</Chip>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Rollout steps */}
        <Card className="p-6">
          <SectionLabel>Rollout sequence</SectionLabel>
          <ol className="relative mt-5 space-y-6 border-l border-white/10 pl-6">
            {rolloutSteps.map((s, i) => (
              <motion.li
                key={s.id}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="relative"
              >
                <span className={`absolute -left-[31px] grid size-5 place-items-center rounded-full border text-[9px] font-bold ${
                  s.state === "complete" ? "border-mint/50 bg-mint/15 text-mint"
                  : s.state === "active" ? "border-gold/60 bg-gold/15 text-gold-soft shadow-glow-gold"
                  : "border-white/15 bg-ink-3 text-mist"
                }`}>
                  {i + 1}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[14px] font-medium ${s.state === "pending" ? "text-mist" : "text-white"}`}>{s.label}</span>
                  <Chip tone={s.state === "complete" ? "mint" : s.state === "active" ? "gold" : "slate"}>
                    {s.state === "complete" ? "Complete" : s.state === "active" ? "In progress" : "Locked"}
                  </Chip>
                </div>
                <p className="mt-1 text-[12.5px] text-mist">{s.detail}</p>
              </motion.li>
            ))}
          </ol>
        </Card>

        <div className="space-y-6">
          {/* Feature flags */}
          <Card className="p-5">
            <SectionLabel>Feature flags · per tenant</SectionLabel>
            <div className="mt-3 space-y-2">
              {featureFlags.map((f) => (
                <div key={f.key} className="flex items-center gap-3 rounded-lg border border-white/6 px-3.5 py-2.5">
                  {f.enabled
                    ? <ToggleRight size={20} className="shrink-0 text-mint" />
                    : <ToggleLeft size={20} className="shrink-0 text-mist/50" />}
                  <div className="min-w-0 flex-1">
                    <div className={`text-[12.5px] font-medium ${f.enabled ? "text-white" : "text-mist"}`}>{f.label}</div>
                  </div>
                  <Chip tone={f.scope === "Future vision" ? "slate" : f.scope === "Pilot" ? "amber" : "blue"}>{f.scope}</Chip>
                </div>
              ))}
            </div>
          </Card>

          {/* Integrations */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Plug size={14} className="text-blue-soft" />
              <SectionLabel>Integration health</SectionLabel>
            </div>
            <div className="mt-3 space-y-2.5">
              {integrations.map((i) => (
                <div key={i.name} className="flex items-center gap-3 text-[12.5px]">
                  <StatusChip status={i.status} dot={i.status === "HEALTHY"} />
                  <span className="font-medium text-fog">{i.name}</span>
                  <span className="ml-auto text-[11px] text-mist">{i.note}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Future vision now lives on its own page — point there */}
      <Link to="/vision" className="mt-8 block">
        <Card className="glass-hover group flex flex-wrap items-center gap-4 overflow-hidden border-gold/25 p-6">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold-soft">
            <Telescope size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold text-white">Future Vision — the roadmap as running software</span>
              <Chip tone="gold">Concept</Chip>
            </div>
            <p className="mt-1 text-[13px] text-mist">Seven future capabilities, each a live animated product screen. Opportunity Radar, Retention Risk, Cross-Agency Benchmarking, Playbook Marketplace and more.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2.5 text-[13px] font-semibold text-ink transition-transform group-hover:translate-x-0.5">
            Explore <ArrowRight size={14} />
          </span>
        </Card>
      </Link>

      <ComplianceNote>
        Tenant isolation is enforced at the data layer — every entity carries agency_id with row-level security.
        Playbook customization is controlled: role, product line, state and agency structure — the ISL core stays versioned upstream.
      </ComplianceNote>
    </div>
  );
}
