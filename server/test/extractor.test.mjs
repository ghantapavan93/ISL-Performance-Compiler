// Unit tests for the extraction engine. Run: npm test  (node --test)
// Covers the happy paths AND the false-positive cases a reviewer would probe.

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeTranscript } from "../src/extractor.mjs";

test("promise with a deadline scores high and captures the time", () => {
  const r = analyzeTranscript("I'll email the final comparison by 4 pm today, I promise.");
  assert.equal(r.promises.length, 1);
  assert.ok(r.promises[0].hasDeadline, "should detect a deadline");
  assert.match(r.promises[0].dueAt, /4 ?pm|4:00/i);
  assert.ok(r.promises[0].confidence >= 0.9, `expected high confidence, got ${r.promises[0].confidence}`);
});

test("promise without a deadline scores lower and is flagged deadline-less", () => {
  const r = analyzeTranscript("I'll send that over and you can take a look.");
  assert.equal(r.promises.length, 1);
  assert.equal(r.promises[0].hasDeadline, false);
  assert.ok(r.promises[0].confidence < 0.8);
});

test("vague follow-up after cost is an execution-debt GAP", () => {
  const r = analyzeTranscript("So that's where the premium lands. I'll send that over and you can take a look.");
  const f = r.findings.find((x) => x.direction === "GAP");
  assert.ok(f, "should detect a direct-close gap");
  assert.equal(f.missingElement, "Direct close · specific next step");
  assert.ok(f.confidence >= 0.9, "cost-context should raise confidence");
});

test("an explicit ask is a direct-close SUCCESS, not a gap", () => {
  const r = analyzeTranscript("That's the price. Would you like to move forward with the bundle today?");
  const f = r.findings[0];
  assert.equal(f.direction, "SUCCESS");
});

test("retention risk: competitor quote + cancellation intent both fire", () => {
  const r = analyzeTranscript("Another company quoted me lower. I might cancel my policy.");
  const labels = r.retentionRisks.map((x) => x.label);
  assert.ok(labels.includes("Competitor quoted lower"));
  assert.ok(labels.includes("Cancellation intent"));
});

test("life events map to review opportunities", () => {
  const r = analyzeTranscript("We just bought a new house and we're expecting a new baby in the spring.");
  const types = r.lifeEvents.map((x) => x.type);
  assert.ok(types.includes("New home"));
  assert.ok(types.includes("New baby"));
});

test("preference + call fatigue is detected", () => {
  const r = analyzeTranscript("Just text me — I'm tired of these long calls.");
  assert.equal(r.preference.channel, "TEXT");
  assert.match(r.preference.note, /fatigued/i);
});

// ── The important part: NO false positives on benign text ────────────────────

test("benign small talk yields zero signals (no false positives)", () => {
  const r = analyzeTranscript("Thanks for calling in today. The weather has been lovely. Have a great afternoon!");
  assert.equal(r.promises.length, 0, "no phantom promises");
  assert.equal(r.findings.length, 0, "no phantom findings");
  assert.equal(r.retentionRisks.length, 0, "no phantom risks");
  assert.equal(r.lifeEvents.length, 0, "no phantom life events");
  assert.equal(r.signalCount, 0);
});

test("empty / null transcript does not throw and yields zero signals", () => {
  assert.equal(analyzeTranscript("").signalCount, 0);
  assert.equal(analyzeTranscript(null).signalCount, 0);
  assert.equal(analyzeTranscript(undefined).signalCount, 0);
});

test("method is labelled honestly as heuristic (not a model)", () => {
  assert.equal(analyzeTranscript("hello").method, "heuristic-rules");
});
