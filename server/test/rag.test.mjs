// Unit tests for the Compiler Copilot RAG engine.
// Run: npm test  (node --test)

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCorpus, retrieve, answerQuestion } from "../src/rag.mjs";
import { resolveViewer } from "../src/store.mjs";

const viewer = resolveViewer("usr_natalie");

test("buildCorpus indexes the tenant's records into cited chunks", () => {
  const corpus = buildCorpus(viewer);
  assert.ok(corpus.length >= 8, `expected a rich corpus, got ${corpus.length}`);
  assert.ok(corpus.every((c) => c.id && c.title && c.route && c._text), "every chunk is retrievable + citable");
});

test("retrieval surfaces the relevant record for a natural question", () => {
  const corpus = buildCorpus(viewer);
  const hits = retrieve(corpus, "why is Sarah behind on closing?", 4);
  assert.ok(hits.length >= 1, "should retrieve something");
  assert.match(hits[0].c._text, /sarah/, "top hit is about Sarah");
});

test("answer is grounded and cites its sources (offline deterministic engine)", async () => {
  const r = await answerQuestion(viewer, "why is Sarah behind on closing?");
  assert.ok(r.answer.length > 0);
  assert.ok(r.citations.length >= 1, "must cite at least one record");
  assert.match(r.answer, /\[1\]/, "claims carry inline citations");
  assert.ok(r.confidence > 0);
  assert.ok(r.citations[0].route.startsWith("/"), "citation links to a real route");
  assert.equal(r.engine, "deterministic (offline)", "no AI env → deterministic path");
});

test("refuses to hallucinate when nothing is retrieved", async () => {
  const r = await answerQuestion(viewer, "what is the recipe for sourdough bread?");
  assert.equal(r.citations.length, 0);
  assert.equal(r.confidence, 0);
  assert.match(r.answer, /couldn't find/i);
});

test("deflects requests for binding insurance advice", async () => {
  const r = await answerQuestion(viewer, "should I buy an annuity policy for this client?");
  assert.equal(r.citations.length, 0);
  assert.match(r.answer, /can't give binding|licensed agents/i);
});

test("overdue-promise question retrieves promise records", async () => {
  const r = await answerQuestion(viewer, "what promises are overdue?");
  assert.ok(r.citations.some((c) => c.type === "Promise"), "cites promise records");
});

test("concept expansion bridges the lexical gap (slipping → overdue promises)", async () => {
  const r = await answerQuestion(viewer, "who is slipping on their commitments?");
  assert.ok(r.citations.some((c) => c.type === "Promise"), "expands 'slipping/commitments' to promise records");
});
