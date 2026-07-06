import type { ReactNode } from "react";
import { motion } from "framer-motion";

// ── Status chips ─────────────────────────────────────────────────────────────

const chipTones: Record<string, string> = {
  gold: "bg-gold/12 text-gold-soft border-gold/25",
  blue: "bg-blue/12 text-blue-soft border-blue/25",
  mint: "bg-mint/12 text-mint border-mint/25",
  rose: "bg-rose/12 text-rose border-rose/25",
  amber: "bg-amber/12 text-amber border-amber/25",
  slate: "bg-white/6 text-mist border-white/12",
};

export function Chip({ tone = "slate", children, dot }: { tone?: keyof typeof chipTones; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap ${chipTones[tone]}`}>
      {dot && <span className="pulse-dot size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const statusTone: Record<string, keyof typeof chipTones> = {
  OPEN: "blue", DUE_SOON: "amber", OVERDUE: "rose", FULFILLED: "mint", ESCALATED: "rose",
  PENDING: "amber", APPROVED: "mint", EDITED: "blue", REJECTED: "slate",
  PENDING_APPROVAL: "amber", ACTIVE: "mint", VERIFYING: "blue", COMPLETED: "mint",
  VERIFIED: "mint", PROMISING_SIGNAL: "blue", NOT_IMPROVED: "rose",
  INSUFFICIENT_EVIDENCE: "slate", NEEDS_MANAGER_REVIEW: "amber", AWAITING_CALL: "slate",
  SUCCEEDED: "mint", FAILED: "rose", RETRY_QUEUED: "amber", REPLAYED: "mint", DUPLICATE_SKIPPED: "blue",
  HIGH: "rose", MEDIUM: "amber", LOW: "blue",
  DETECTED: "rose", SPRINT_ASSIGNED: "blue", RESOLVED: "mint",
  HEALTHY: "mint", NOT_CONNECTED: "slate",
  PUBLISHED: "mint", DRAFT: "amber", DEPRECATED: "slate",
};

export function StatusChip({ status, dot }: { status: string; dot?: boolean }) {
  return <Chip tone={statusTone[status] ?? "slate"} dot={dot}>{status.replaceAll("_", " ")}</Chip>;
}

// ── Cards ────────────────────────────────────────────────────────────────────

export function Card({ children, className = "", hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={`glass ${hover ? "glass-hover" : ""} ${className}`}>{children}</div>;
}

export function SectionLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`label-caps ${className}`}>{children}</div>;
}

// ── Page header ──────────────────────────────────────────────────────────────

export function PageHeader({ kicker, title, sub, right }: { kicker: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-3"
        >
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="h-px w-10 origin-left bg-gradient-to-r from-gold to-transparent"
          />
          <SectionLabel className="text-gold-soft/90!">{kicker}</SectionLabel>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 font-display text-[38px] leading-[1.08] tracking-tight text-white sm:text-[44px]"
        >
          {title}
        </motion.h1>
        {sub && (
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3.5 max-w-2xl text-[15px] leading-relaxed text-mist"
          >
            {sub}
          </motion.p>
        )}
      </div>
      {right && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="flex items-center gap-2"
        >
          {right}
        </motion.div>
      )}
    </div>
  );
}

// ── Metric tile ──────────────────────────────────────────────────────────────

export function MetricTile({ label, value, delta, tone = "slate", sub }: {
  label: string; value: string; delta?: string; tone?: keyof typeof chipTones; sub?: string;
}) {
  return (
    <Card className="px-5 py-4">
      <div className="label-caps">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight text-white">{value}</span>
        {delta && <Chip tone={tone}>{delta}</Chip>}
      </div>
      {sub && <div className="mt-1.5 text-xs text-mist">{sub}</div>}
    </Card>
  );
}

// ── Confidence meter ─────────────────────────────────────────────────────────

export function ConfidenceMeter({ value, label = "AI confidence" }: { value: number; label?: string }) {
  const pct = Math.round(value * 100);
  const tone = pct >= 90 ? "bg-mint" : pct >= 75 ? "bg-blue" : "bg-amber";
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[11px] text-mist">{label}</span>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className={`h-full rounded-full ${tone}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <span className="font-mono text-[11px] text-fog">{pct}%</span>
    </div>
  );
}

// ── Avatar ───────────────────────────────────────────────────────────────────

const avatarPalette = ["from-gold/70 to-amber/50", "from-blue/70 to-blue/40", "from-mint/60 to-blue/40", "from-rose/60 to-amber/40"];
export function Avatar({ initials, i = 0, size = "size-9", src }: { initials: string; i?: number; size?: string; src?: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt={initials}
        className={`${size} photo-dark shrink-0 rounded-full object-cover ring-1 ring-white/25`}
      />
    );
  }
  return (
    <div className={`${size} shrink-0 rounded-full bg-gradient-to-br ${avatarPalette[i % avatarPalette.length]} grid place-items-center text-[11px] font-bold text-ink`}>
      {initials}
    </div>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────

export function EmptyState({ title, sub }: { title: string; sub: string }) {
  return (
    <Card className="grid place-items-center px-6 py-14 text-center">
      <div className="text-sm font-medium text-fog">{title}</div>
      <div className="mt-1 max-w-sm text-xs leading-relaxed text-mist">{sub}</div>
    </Card>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────────

export function Button({ children, onClick, variant = "primary", disabled, className = "" }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string;
  variant?: "primary" | "ghost" | "danger" | "gold";
}) {
  const styles = {
    primary: "bg-blue text-ink hover:bg-blue-soft font-semibold",
    gold: "bg-gold text-ink hover:bg-gold-soft font-semibold",
    ghost: "border border-white/12 text-fog hover:border-white/25 hover:text-white",
    danger: "border border-rose/30 text-rose hover:bg-rose/10",
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-3.5 py-2 text-[13px] transition-all disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

// ── Disclaimer strip ─────────────────────────────────────────────────────────

export function ComplianceNote({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3 text-[12px] leading-relaxed text-mist">
      {children}
    </div>
  );
}
