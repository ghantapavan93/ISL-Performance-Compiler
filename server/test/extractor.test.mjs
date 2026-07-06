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

// ── 6-Step scorecard ─────────────────────────────────────────────────────────

test("a full One Call Close scores high with all six steps present", () => {
  const strong = "Thanks for calling, my name is Sarah. Let me ask you a few quick questions. " +
    "I want to make sure you're protected — here's what your coverage includes. " +
    "Do you own or rent? Let me show you the home and auto bundle both ways. " +
    "So that comes out to 240 a month. Would you like to move forward and get started today? " +
    "Great — I'll set you up, let's schedule your onboarding appointment, and who do you know that could use the same help?";
  const r = analyzeTranscript(strong);
  assert.ok(r.callGrade >= 80, `expected a high grade, got ${r.callGrade}`);
  assert.equal(r.scorecard.steps.filter((s) => s.state === "PRESENT").length, 6);
});

test("a vague follow-up scores the ask step lower than a real ask", () => {
  const weakAsk = analyzeTranscript("So that comes out to 240 a month. I'll send that over, take a look and let me know.")
    .scorecard.steps.find((s) => s.key === "ask");
  const realAsk = analyzeTranscript("So that comes out to 240 a month. Would you like to move forward and get started today?")
    .scorecard.steps.find((s) => s.key === "ask");
  assert.notEqual(weakAsk.state, "PRESENT", "a vague follow-up is not a real ask");
  assert.equal(realAsk.state, "PRESENT");
  assert.ok(weakAsk.score < realAsk.score, `weak ask ${weakAsk.score} should be < real ask ${realAsk.score}`);
});

test("scorecard weights sum to 100 and grade never exceeds it", () => {
  const total = analyzeTranscript("").scorecard.steps.reduce((s, x) => s + x.weight, 0);
  assert.equal(total, 100);
  assert.ok(analyzeTranscript("hello").callGrade <= 100);
});
