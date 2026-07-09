// ─────────────────────────────────────────────────────────────────────────────
// Insurance compliance constants (NAIC Model Regulation #275).
//
// #275 (Suitability in Annuity Transactions, 2020 best-interest revision) maps
// cleanly onto an evidence/provenance product:
//   • Documentation Obligation (§6.C): a WRITTEN record of any recommendation and
//     its basis must be made at the time of recommendation or sale.
//   • Recordkeeping (§9): retain the consumer info, disclosures — explicitly
//     INCLUDING "summaries of oral disclosures" — for a state-specified number of
//     years. That "summaries of oral disclosures" scope is exactly the evidence a
//     platform extracts from recorded/transcribed agent calls.
//
// Honest scope: #275 is a MODEL regulation (binds only where a state adopts it,
// ~40+ states) and is annuity-scoped; retention periods are per-jurisdiction and
// can be tolled longer by litigation. Treated here as directional labeling, not
// legal advice. Re-verify per state before production.
// ─────────────────────────────────────────────────────────────────────────────

export const DOCUMENTATION_OBLIGATION =
  "NAIC Model #275 §6.C — a written record of any recommendation and its basis must be made at the time of recommendation or sale.";

export const ORAL_DISCLOSURE_NOTE =
  "Retention scope explicitly covers summaries of oral disclosures — i.e. evidence extracted from recorded calls.";

// Representative per-state retention (years) from the NAIC MC-90 records chart.
// AZ is a 3–5 range; the conservative maximum is stored.
export const RETENTION_YEARS_BY_STATE = { AL: 3, AK: 5, AZ: 5, AR: 5, CA: 5 };
export const DEFAULT_RETENTION_YEARS = 5;

export function retentionForState(state) {
  return RETENTION_YEARS_BY_STATE[String(state || "").toUpperCase()] ?? DEFAULT_RETENTION_YEARS;
}
