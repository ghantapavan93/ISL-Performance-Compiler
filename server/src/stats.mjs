// ─────────────────────────────────────────────────────────────────────────────
// Statistically-honest verification math.
//
// The Verification Window asks "did the behavior actually change?" over a small,
// growing number of comparable calls. Two research-grounded rules apply:
//
//  • Small-N proportion confidence → the WILSON score interval, not Wald. The
//    Wald interval's half-width sqrt(p(1-p)/n) collapses to ZERO at p=0 or p=1,
//    falsely implying certainty (Brown, Cai & DasGupta 2001, Stat. Sci. 16:101).
//    Wilson (1927) stays sensible at the extremes and at small n.
//
//  • Continuous monitoring → an ANYTIME-VALID bound. Re-checking a fixed-horizon
//    interval as calls accrue ("peeking") inflates the false-positive rate up to
//    ~5x (Johari/Pekelis/Walsh, Op. Res. 2021, arXiv:1512.04922; Ramdas &
//    Waudby-Smith, ACM WebConf 2023, arXiv:2302.10108). A confidence *sequence*
//    is valid at EVERY stopping time, so the window can be watched call-by-call
//    without a peeking penalty. It is wider than the fixed-horizon interval by
//    design — that width is the honesty.
//
// All functions are pure and unit-tested (see test/stats.test.mjs).
// ─────────────────────────────────────────────────────────────────────────────

const r4 = (n) => Math.round(n * 1e4) / 1e4;
const pct = (n) => `${Math.round(n * 100)}%`;

// Wilson score interval for a binomial proportion (z=1.96 → 95%).
export function wilsonInterval(successes, n, z = 1.96) {
  if (n <= 0) return { point: 0, lo: 0, hi: 1, n: 0 };
  const p = successes / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const margin = (z / denom) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return { point: r4(p), lo: r4(Math.max(0, center - margin)), hi: r4(Math.min(1, center + margin)), n };
}

// Anytime-valid confidence sequence for a bounded [0,1] proportion. Sub-Gaussian
// (Hoeffding-type) fixed-horizon half-width sqrt(ln(2/alpha)/(2n)) inflated by a
// union-over-time (iterated-logarithm) term so the bound holds at every n, not
// one pre-committed n — the defining property that separates a confidence
// SEQUENCE from a fixed-horizon CI (Howard et al. 2021; Johari et al. 2021).
export function anytimeValidInterval(successes, n, alpha = 0.05) {
  if (n <= 0) return { point: 0, lo: 0, hi: 1, radius: 1, n: 0 };
  const p = successes / n;
  const lil = Math.log(Math.log2(2 * n) + 1); // union-over-time inflation
  const radius = Math.sqrt((Math.log(2 / alpha) + 2 * lil) / (2 * n));
  return { point: r4(p), lo: r4(Math.max(0, p - radius)), hi: r4(Math.min(1, p + radius)), radius: r4(radius), n };
}

// Evaluate a verification window from its calls. Successes = comparable calls
// with the behavior present. targetRate is the bar the behavior must clear
// (default 0.5 = "present on the majority, provably at 95%").
//
// decision:
//   CONFIRMED     — Wilson 95% LOWER bound clears the bar (proven, not just observed)
//   TRENDING      — point estimate clears the bar but the interval still spans below it
//                   (the honest replacement for a naive "N of M → done": keep watching)
//   NOT_CONFIRMED — point estimate is below the bar
//   INSUFFICIENT  — too few comparable calls to say anything
export function evaluateWindow(calls, targetRate = 0.5, minObservations = 3) {
  const comparable = (calls || []).filter((c) => c.comparable && c.behaviorPresent !== null && c.behaviorPresent !== undefined);
  const n = comparable.length;
  const successes = comparable.filter((c) => c.behaviorPresent === true).length;
  const wilson = wilsonInterval(successes, n);
  const anytime = anytimeValidInterval(successes, n);

  let decision, rationale;
  if (n < minObservations) {
    decision = "INSUFFICIENT";
    rationale = `Only ${n} comparable call${n === 1 ? "" : "s"} — need at least ${minObservations} before a statistically meaningful read.`;
  } else if (wilson.lo >= targetRate) {
    decision = "CONFIRMED";
    rationale = `95% Wilson lower bound ${pct(wilson.lo)} clears the ${pct(targetRate)} bar — the behavior change is confirmed, not just observed.`;
  } else if (wilson.point >= targetRate) {
    decision = "TRENDING";
    rationale = `Observed rate ${pct(wilson.point)} is strong, but the 95% interval still reaches below ${pct(targetRate)} (lower bound ${pct(wilson.lo)}). The window stays open — no early "peeking" call.`;
  } else {
    decision = "NOT_CONFIRMED";
    rationale = `Observed rate ${pct(wilson.point)} is below the ${pct(targetRate)} bar.`;
  }
  return { successes, n, targetRate: r4(targetRate), wilson, anytime, decision, rationale };
}
