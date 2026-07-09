// Unit tests for the verification statistics + tamper-evident audit chain.
// Run: npm test  (node --test)

import { test } from "node:test";
import assert from "node:assert/strict";
import { wilsonInterval, anytimeValidInterval, evaluateWindow } from "../src/stats.mjs";
import { chainHash, verifyChain } from "../src/hashchain.mjs";
import { routeByConfidence } from "../src/hitl.mjs";

// ── Wilson score interval ────────────────────────────────────────────────────

test("Wilson 4/5 at 95% matches the known interval ~[0.376, 0.964]", () => {
  const w = wilsonInterval(4, 5);
  assert.ok(Math.abs(w.lo - 0.376) < 0.01, `lo ${w.lo}`);
  assert.ok(Math.abs(w.hi - 0.964) < 0.01, `hi ${w.hi}`);
  assert.equal(w.point, 0.8);
});

test("Wilson does NOT collapse at p=1 (where Wald would give [1,1])", () => {
  const w = wilsonInterval(5, 5);
  assert.ok(w.hi <= 1, "hi capped at 1");
  assert.ok(w.lo < 1 && w.lo > 0.5, `lower bound must be < 1 and meaningful, got ${w.lo}`);
});

test("Wilson lower bound is monotonic in successes", () => {
  assert.ok(wilsonInterval(2, 5).lo < wilsonInterval(4, 5).lo);
});

test("Wilson with n=0 is the safe [0,1], not a divide-by-zero", () => {
  const w = wilsonInterval(0, 0);
  assert.deepEqual([w.lo, w.hi], [0, 1]);
});

// ── Anytime-valid confidence sequence ────────────────────────────────────────

test("anytime-valid interval is WIDER than the fixed-horizon Wilson (peeking-safe)", () => {
  const w = wilsonInterval(4, 5);
  const a = anytimeValidInterval(4, 5);
  assert.ok(a.lo <= w.lo && a.hi >= w.hi, `anytime [${a.lo},${a.hi}] should contain Wilson [${w.lo},${w.hi}]`);
});

test("anytime-valid radius shrinks as n grows", () => {
  assert.ok(anytimeValidInterval(8, 10).radius < anytimeValidInterval(4, 5).radius);
});

// ── evaluateWindow decision logic ────────────────────────────────────────────

const call = (comparable, behaviorPresent) => ({ comparable, behaviorPresent });

test("evaluateWindow: too few comparable calls → INSUFFICIENT", () => {
  const r = evaluateWindow([call(true, true), call(false, null)]);
  assert.equal(r.decision, "INSUFFICIENT");
  assert.equal(r.n, 1);
});

test("evaluateWindow: 3 of 4 comparable → TRENDING (point strong, CI still spans below bar)", () => {
  // The seeded window: vc_1/2/4 present, vc_5 absent, vc_3 excluded (not comparable).
  const r = evaluateWindow([call(true, true), call(true, true), call(false, null), call(true, true), call(true, false)]);
  assert.equal(r.n, 4);
  assert.equal(r.successes, 3);
  assert.equal(r.decision, "TRENDING");
  assert.ok(r.wilson.lo < 0.5 && r.wilson.point >= 0.5, "the honest replacement for a naive 'N of M → done'");
});

test("evaluateWindow: 5 of 5 clears the 50% bar → CONFIRMED", () => {
  const calls = Array.from({ length: 5 }, () => call(true, true));
  assert.equal(evaluateWindow(calls).decision, "CONFIRMED");
});

test("evaluateWindow: mostly-absent behavior → NOT_CONFIRMED", () => {
  const calls = [call(true, false), call(true, false), call(true, false), call(true, true)];
  assert.equal(evaluateWindow(calls).decision, "NOT_CONFIRMED");
});

// ── Tamper-evident audit chain ───────────────────────────────────────────────

function buildChain(entries) {
  let prev = "";
  return entries.map((e, i) => {
    const withSeq = { ...e, seq: i + 1, prevHash: prev };
    withSeq.hash = chainHash(prev, withSeq);
    prev = withSeq.hash;
    return withSeq;
  });
}

test("hash chain verifies for an untampered log", () => {
  const chain = buildChain([
    { agencyId: "a", at: "t1", actor: "AI", actorType: "AI", action: "X", target: "t", detail: "d1" },
    { agencyId: "a", at: "t2", actor: "Nat", actorType: "HUMAN", action: "Y", target: "t", detail: "d2" },
  ]);
  assert.deepEqual(verifyChain(chain), { ok: true, length: 2, brokenAt: null });
});

test("editing a past entry breaks the chain and reports where", () => {
  const chain = buildChain([
    { agencyId: "a", at: "t1", actor: "AI", actorType: "AI", action: "X", target: "t", detail: "original" },
    { agencyId: "a", at: "t2", actor: "Nat", actorType: "HUMAN", action: "Y", target: "t", detail: "d2" },
  ]);
  chain[0].detail = "tampered"; // mutate a past record without recomputing hashes
  const res = verifyChain(chain);
  assert.equal(res.ok, false);
  assert.equal(res.brokenAt, 1);
});

// ── HITL routing tiers ───────────────────────────────────────────────────────

test("HITL routes by confidence: >95 auto · 80–95 standard · <80 escalate", () => {
  assert.equal(routeByConfidence(0.97), "AUTO_ACCEPT");
  assert.equal(routeByConfidence(0.9), "STANDARD_REVIEW");
  assert.equal(routeByConfidence(0.72), "ESCALATE");
});
