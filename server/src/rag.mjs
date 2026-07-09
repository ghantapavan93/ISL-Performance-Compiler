// ─────────────────────────────────────────────────────────────────────────────
// Compiler Copilot — a retrieval-augmented assistant grounded in the agency's
// OWN records. Three real stages, the same honest, swappable shape as the
// extractor:
//
//   1. INDEX     buildCorpus(viewer) turns the tenant's live records (producers,
//                execution debt, promises, capsules, verification, leads,
//                renewals, playbooks…) into retrievable, cited chunks.
//   2. RETRIEVE  retrieve(corpus, query) scores chunks by lexical relevance with
//                field boosts + phrase + entity matching (a transparent BM25-lite
//                stand-in for a vector store + embeddings / pgvector).
//   3. GROUND    answerQuestion() composes an answer ONLY from retrieved chunks,
//                every claim carrying a [n] citation back to a real record. It
//                refuses when nothing is retrieved (no hallucination) and deflects
//                requests for licensed advice.
//
// Retrieval and synthesis run on a FREE, self-hostable local model (Ollama —
// llama3.1 + nomic-embed-text) when one is attached (AI=ollama); otherwise both
// stages use a deterministic offline path so every answer stays traceable and the
// suite stays hermetic. No paid API, no keys. Tenant isolation is inherited from
// scoped() — the Copilot can only ever see one agency's records.
// ─────────────────────────────────────────────────────────────────────────────

import { db, scoped } from "./store.mjs";
import { isAiReady, embed, generate, aiInfo } from "./aiprovider.mjs";

const round = (n) => Math.round(n * 100) / 100;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const truncate = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const usdK = (n) => `$${(Number(n || 0) / 1000).toFixed(1)}k`;

function chunk(o) {
  return { keywords: [], ...o, _text: `${o.title} ${o.text} ${(o.keywords || []).join(" ")}`.toLowerCase() };
}

// ── 1 · Index: the tenant's records → cited chunks ───────────────────────────

export function buildCorpus(viewer) {
  const C = [];
  const agencyName = db.agencies.find((a) => a.id === viewer.agencyId)?.name ?? "the agency";

  for (const p of scoped("producers", viewer)) {
    C.push(chunk({
      id: `prod_${p.id}`, type: "Producer", title: `Producer · ${p.name}`, route: `/producers/${p.id}`,
      text: `${p.name} close rate ${p.closeRate}% expected ${p.expectedCloseRate}% premium ${usdK(p.premiumMTD)} MTD, ${p.tenureMonths} months tenure, ${p.callsThisWeek} calls, ${p.quotesThisWeek} quotes. ${p.headline}.`,
      keywords: [p.name, "producer", "close rate", "closing", "premium", "diagnostic", "performance"],
      answer: `${p.name} is closing at ${p.closeRate}% against an expected ${p.expectedCloseRate}% — ${p.headline.toLowerCase()}`,
    }));
  }

  for (const d of scoped("debts", viewer)) {
    C.push(chunk({
      id: `debt_${d.id}`, type: "Execution debt", title: `Execution debt · ${d.producerName}`, route: `/evidence/${d.id}`,
      text: `${d.producerName} ${d.behaviorGap}. ${d.pattern} Detected in ${d.evidenceCount} of ${d.evidenceTotal} comparable calls. Urgency ${d.urgency}. Recommended: ${d.recommendedSprint}.`,
      keywords: [d.producerName, "execution debt", "behavior gap", "pattern", d.behaviorGap, "sprint", "coaching"],
      answer: `${d.producerName} has an execution-debt pattern — ${d.behaviorGap.toLowerCase()} — found in ${d.evidenceCount} of ${d.evidenceTotal} comparable calls (${d.urgency} urgency); the recommended fix is the ${d.recommendedSprint}`,
    }));
  }

  for (const p of scoped("promises", viewer)) {
    C.push(chunk({
      id: `prom_${p.id}`, type: "Promise", title: `Promise · ${p.clientName}`, route: "/promises",
      text: `${p.ownerName} promised ${p.clientName}: ${p.text}. Due ${p.dueAt}. Status ${p.status}. ${p.sourceQuote || ""}`,
      keywords: [p.clientName, p.ownerName, "promise", "commitment", "due", p.status.toLowerCase(), "follow up"],
      answer: `${p.ownerName} promised ${p.clientName} to ${p.text.toLowerCase()} (due ${p.dueAt}) — currently ${p.status.replace("_", " ").toLowerCase()}`,
    }));
  }

  for (const c of scoped("clients", viewer)) {
    C.push(chunk({
      id: `cli_${c.id}`, type: "Client capsule", title: `Client · ${c.name}`, route: `/clients/${c.id}`,
      text: `${c.name} stage ${c.stage}. ${c.reasonForContact || ""} ${c.continuityRisk ? "Continuity risk: " + (c.riskReason || "") : ""} Next best action: ${c.nextBestAction || ""}. Interest: ${(c.productInterest || []).join(", ")}.`,
      keywords: [c.name, "client", "capsule", "continuity", c.continuityRisk ? "at risk retention" : "", "next best action"],
      answer: `${c.name} is at the ${String(c.stage).toLowerCase().replace("_", " ")} stage${c.continuityRisk ? `, flagged a continuity risk (${c.riskReason})` : ""}; the next best action is: ${c.nextBestAction || "—"}`,
    }));
  }

  for (const w of scoped("windows", viewer)) {
    C.push(chunk({
      id: `vw_${w.id}`, type: "Verification", title: `Verification · ${w.producerName}`, route: `/verification/${w.id}`,
      text: `Verification window for ${w.producerName}: ${w.behavior}. Threshold ${w.successThreshold} of ${w.requiredCallCount} comparable calls. Status ${w.status}.`,
      keywords: [w.producerName, "verification", "verified", "behavior change", w.behavior, "window", "confirmed"],
      answer: `${w.producerName}'s "${w.behavior}" is being verified over ${w.requiredCallCount} comparable calls — the statistical read (Wilson + anytime-valid) is on the Verification Window`,
    }));
  }

  for (const o of scoped("outcomes", viewer)) {
    const close = (o.metrics || []).find((m) => /close rate/i.test(m.label));
    C.push(chunk({
      id: `out_${o.id}`, type: "Outcome", title: `Outcome · ${o.producerName}`, route: `/outcomes/${o.id}`,
      text: `Outcome review for ${o.producerName}. ${(o.metrics || []).map((m) => `${m.label} ${m.before}${m.unit}→${m.after}${m.unit}`).join(", ")}. ${o.caveat}`,
      keywords: [o.producerName, "outcome", "result", "before after", "impact", "close rate", "improvement"],
      answer: `After the sprint, ${o.producerName}'s numbers moved${close ? ` — close rate ${close.before}${close.unit} → ${close.after}${close.unit}` : ""} (associated movement on seeded demo data, not automatic causation)`,
    }));
  }

  for (const pb of scoped("playbooks", viewer)) {
    C.push(chunk({
      id: `pb_${pb.id}`, type: "Playbook", title: `Playbook · ${pb.name}`, route: "/playbooks", keywords: [pb.name, "playbook", pb.category, pb.role, "expected behavior", "standard"],
      text: `${pb.name} (${pb.category}, ${pb.role}). Expected: ${pb.expectedBehavior} Verification: ${pb.verificationRule}. Version ${pb.currentVersion}, deployed to ${pb.deployedAgencies} agencies.`,
      answer: `The ${pb.name} playbook (${pb.currentVersion}) expects: ${pb.expectedBehavior.toLowerCase()} verified by "${pb.verificationRule}"`,
    }));
  }

  for (const l of scoped("leads", viewer)) {
    const late = l.nextTouchIn < 0;
    C.push(chunk({
      id: `lead_${l.id}`, type: "Lead", title: `Lead · ${l.name}`, route: "/leads", keywords: [l.name, "lead", "sdr", "follow up", l.source, late ? "overdue slipping" : "", l.stage.toLowerCase()],
      text: `Lead ${l.name} from ${l.source}, stage ${l.stage}, ${l.touchCount} touches, ${late ? Math.abs(l.nextTouchIn) + " days overdue for follow-up" : "next touch in " + l.nextTouchIn + " days"}, potential ${usdK(l.potentialPremium)}.`,
      answer: `${l.name} (${l.source}, ${usdK(l.potentialPremium)} potential) is ${late ? `${Math.abs(l.nextTouchIn)} days overdue for follow-up` : "on cadence"} at ${l.touchCount} touches`,
    }));
  }

  for (const r of scoped("renewals", viewer)) {
    C.push(chunk({
      id: `rn_${r.id}`, type: "Renewal", title: `Renewal · ${r.clientName}`, route: "/retention", keywords: [r.clientName, "renewal", "retention", "rate increase", r.riskLevel.toLowerCase() + " risk", r.saved ? "saved" : "at risk"],
      text: `${r.clientName} ${r.product} renews in ${r.renewalInDays} days, ${r.changePercent}% rate change, ${usdK(r.premium)} premium, ${r.riskLevel} risk, ${r.saved ? "save logged" : "not yet saved"}. ${r.note || ""}`,
      answer: `${r.clientName}'s ${r.product} renews in ${r.renewalInDays} days with a +${r.changePercent}% increase (${r.riskLevel} risk, ${usdK(r.premium)}) — ${r.saved ? "a save call is logged" : "no save call logged yet"}`,
    }));
  }

  for (const cs of scoped("crossSell", viewer)) {
    C.push(chunk({
      id: `cs_${cs.id}`, type: "Cross-sell", title: `Cross-sell · ${cs.clientName}`, route: "/retention", keywords: [cs.clientName, "cross-sell", "multi-line", "multi-lining", cs.missing, "opportunity"],
      text: `${cs.clientName} carries ${(cs.has || []).join(" + ")} but not ${cs.missing} — ${usdK(cs.potentialPremium)} potential. Trigger: ${cs.trigger}.`,
      answer: `${cs.clientName} has ${(cs.has || []).join(" + ")} but no ${cs.missing} — ${usdK(cs.potentialPremium)} of multi-lining potential (${cs.trigger.toLowerCase()})`,
    }));
  }

  return C;
}

// ── 2 · Retrieve: lexical relevance with field boosts (embeddings-swappable) ──

const STOP = new Set("the a an of to in on for is are was were be been by with and or vs at as it this that these those how why what who which whom my our your their when do does did i we you they he she has have had will would should can could about into".split(" "));
const terms = (q) => String(q || "").toLowerCase().replace(/[^a-z0-9%$ ]/g, " ").split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Light stemmer so plural queries match singular records ("promises" → "promise").
const stem = (t) => {
  if (t.length <= 3) return t;
  if (t.endsWith("ies")) return t.slice(0, -3) + "y";
  if (t.endsWith("es") && t.length > 4) return t.slice(0, -2);
  if (t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
};
function scoreTerm(c, t, weight) {
  const st = stem(t);
  let s = 0;
  if (c.title.toLowerCase().includes(st)) s += 3 * weight;                         // title/entity
  s += (c._text.match(new RegExp(`\\b${escapeRe(st)}`, "g")) || []).length * weight; // body freq
  if ((c.keywords || []).some((kw) => kw.toLowerCase().includes(st))) s += 1 * weight; // keyword
  return s;
}

export function retrieve(corpus, query, k = 4) {
  const qt = terms(query);
  if (!qt.length) return [];
  const origin = new Set(qt);
  // Concept expansion happens HERE, at reduced weight, so the original terms
  // always dominate ranking — recall without losing precision.
  const expansions = [];
  for (const t of qt) for (const syn of SYNONYMS[t] || []) for (const w of terms(syn)) if (!origin.has(w)) expansions.push(w);
  const phrase = qt.join(" ");
  const scored = corpus.map((c) => {
    let s = 0;
    for (const t of qt) s += scoreTerm(c, t, 1);
    for (const e of expansions) s += scoreTerm(c, e, 0.6);
    if (qt.length > 1 && c._text.includes(phrase)) s += 3;              // exact-phrase boost
    return { c, score: round(s) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
  return scored;
}

// Concept expansion — bridge the lexical gap so "who's slipping on commitments?"
// still finds "overdue promises". Free, no model needed; also enriches the text
// we embed. Applied to both retrieval paths.
const SYNONYMS = {
  slipping: ["overdue", "behind", "late", "at risk"],
  behind: ["low", "weak", "below", "struggling", "underperforming"],
  struggling: ["behind", "weak", "gap", "low"],
  commitment: ["promise"], commitments: ["promises"], commit: ["promise"],
  churn: ["retention", "cancel", "at risk", "renewal"],
  leaving: ["retention", "cancel", "at risk", "churn"],
  risk: ["overdue", "at risk", "slipping"],
  closing: ["close rate", "direct close", "conversion"],
  performance: ["close rate", "premium", "production", "diagnostic"],
  best: ["ahead", "top", "strongest"], worst: ["behind", "weakest", "lowest"],
  upsell: ["cross-sell", "multi-lining", "bundle"], "cross-sell": ["multi-lining", "bundle"],
  opportunities: ["cross-sell", "life event", "renewal", "leads"],
  verified: ["verification", "confirmed", "behavior change"],
  overdue: ["late", "slipping", "at risk"],
};
export function expandQuery(query) {
  const seen = new Set(terms(query));
  const extra = [];
  for (const t of [...seen]) for (const syn of SYNONYMS[t] || []) if (!seen.has(syn)) { seen.add(syn); extra.push(syn); }
  return extra.length ? `${query} ${extra.join(" ")}` : query;
}

// ── 2b · Semantic retrieval via free local embeddings (Ollama) ────────────────
// Only runs when a local model is reachable; returns null to signal "fall back to
// lexical". Chunk vectors are cached by text so we embed each record once.

const _embCache = new Map(); // chunk._text → vector

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

async function retrieveSemantic(corpus, query, k = 4) {
  const need = corpus.filter((c) => !_embCache.has(c._text));
  if (need.length) {
    const vecs = await embed(need.map((c) => c._text));
    if (!vecs) return null; // embeddings unavailable → caller uses lexical
    need.forEach((c, i) => _embCache.set(c._text, vecs[i]));
  }
  const qv = (await embed([expandQuery(query)]))?.[0];
  if (!qv) return null;
  return corpus
    .map((c) => ({ c, score: round(cosine(qv, _embCache.get(c._text))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .filter((x) => x.score > 0.3); // similarity floor — semantic no-match → refuse
}

// ── 3 · Ground: compose a cited answer from retrieved chunks only ─────────────

const ADVICE_RE = /\b(should (i|we|they|he|she|you)|which (policy|coverage|annuity|plan) should|recommend (a|an|the)?\s*(policy|coverage|annuity|plan)|is .{0,30}\b(a good|the best)\b.{0,20}(policy|plan|deal|coverage|annuity)|buy .*(policy|annuity|coverage))\b/i;

const SUGGESTIONS = [
  "Why is Sarah behind on closing?",
  "What promises are overdue?",
  "Which renewals are at risk?",
  "Who are my overdue leads?",
  "Has the direct-close behavior been verified?",
];

// Grounded generation prompt — the model may answer ONLY from the numbered
// context and must cite [n]; the guardrail is repeated so a local model honors it.
function groundedPrompt(question, hits, history) {
  const context = hits.map((h, i) => `[${i + 1}] ${h.c.title} — ${h.c.text}`).join("\n");
  const convo = (history || []).slice(-6).map((t) => `${t.role === "assistant" ? "Assistant" : "User"}: ${t.content}`).join("\n");
  return [
    convo && `Earlier in this conversation:\n${convo}\n`,
    `Question: ${question}`,
    `\nCONTEXT (this agency's own records):\n${context}`,
    `\nAnswer in 2–4 sentences using ONLY the context above, citing each claim with [n]. If the context doesn't answer it, say so. Do not give binding insurance or financial advice.`,
  ].filter(Boolean).join("\n");
}
const SYSTEM = "You are the Compiler Copilot for one insurance agency's execution platform. Answer only from the numbered CONTEXT records provided, cite every claim with [n], and never invent facts. Never give binding insurance or financial advice — surface review opportunities for licensed agents instead. Be concise.";

function extractiveAnswer(hits) {
  return hits.slice(0, 3).map((h, i) => `${cap(h.c.answer)} [${i + 1}]`).join(" ");
}

export async function answerQuestion(viewer, question, history = []) {
  const agencyName = db.agencies.find((a) => a.id === viewer.agencyId)?.name ?? "the agency";
  const base = { suggestions: SUGGESTIONS };

  const q = String(question || "").trim();
  if (!q) return { answer: `Ask me anything about ${agencyName}'s execution — a producer, an overdue promise, execution debt, verification, leads, or renewals.`, citations: [], retrievedCount: 0, confidence: 0, method: "idle", engine: "deterministic (offline)", ...base };

  const corpus = buildCorpus(viewer);

  // Guardrail: never give binding insurance/financial advice.
  if (ADVICE_RE.test(q)) {
    return { answer: "I surface execution facts and review opportunities for licensed agents — I can't give binding insurance or financial advice. I can show you the record behind any decision, though.", citations: [], retrievedCount: corpus.length, confidence: 0, method: "guardrail", engine: "deterministic (offline)", ...base };
  }

  // Retrieve: prefer free local-embedding semantic search; fall back to lexical.
  let hits = null;
  let retrievalMode = "lexical";
  if (await isAiReady()) {
    const sem = await retrieveSemantic(corpus, q, 4);
    if (sem) { hits = sem; retrievalMode = "semantic"; }
  }
  if (hits === null) hits = retrieve(corpus, q, 4); // retrieve() expands internally

  if (!hits.length) {
    return { answer: `I couldn't find that in ${agencyName}'s records. Try asking about a producer, an overdue promise, execution debt, a verification window, leads, or renewals.`, citations: [], retrievedCount: corpus.length, confidence: 0, method: `${retrievalMode} retrieval`, engine: "deterministic (offline)", ...base };
  }

  const citations = hits.map((h, i) => ({ n: i + 1, id: h.c.id, title: h.c.title, type: h.c.type, route: h.c.route, snippet: truncate(h.c.text, 140), score: round(h.score) }));

  // Ground: free local model generates over the retrieved context; if it's not
  // reachable (or errors), a deterministic extractive synthesis stands in.
  let answer = null, engine = "deterministic (offline)";
  if (await isAiReady()) {
    const gen = await generate({ system: SYSTEM, prompt: groundedPrompt(q, hits, history) });
    if (gen) { answer = gen; engine = `ollama:${aiInfo().chatModel}`; }
  }
  if (!answer) answer = extractiveAnswer(hits);

  const generated = engine.startsWith("ollama");
  const method = `${retrievalMode} retrieval + ${generated ? aiInfo().chatModel + " generation" : "grounded extractive synthesis"}`;
  const top = hits[0].score;
  const confidence = retrievalMode === "semantic" ? round(Math.min(0.97, 0.55 + top * 0.4)) : round(Math.min(0.96, 0.45 + top * 0.05));
  return { answer, citations, retrievedCount: corpus.length, confidence, method, engine, nextRoute: hits[0].c.route, ...base };
}
