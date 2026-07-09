// ─────────────────────────────────────────────────────────────────────────────
// Human-in-the-loop routing for AI-extracted findings.
//
// HITL only scales when you route a SUBSET to humans by confidence + risk, not
// every finding (Databricks HITL engineering; Google Document AI HITL). A common
// concrete tiering (inclusive lower bounds): ≥95% auto-accept · 80–95% standard
// approval · <80% escalate. Every tier stays human-overridable — auto-accept
// means "no reviewer required," not "unauditable."
// ─────────────────────────────────────────────────────────────────────────────

export const HITL_AUTO_ACCEPT = 0.95; // ≥ this → no reviewer required
export const HITL_STANDARD = 0.80;    // ≥ this → standard approval queue; below → escalate

export function routeByConfidence(confidence) {
  const c = Number(confidence) || 0;
  if (c >= HITL_AUTO_ACCEPT) return "AUTO_ACCEPT";
  if (c >= HITL_STANDARD) return "STANDARD_REVIEW";
  return "ESCALATE";
}
