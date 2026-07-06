// ─────────────────────────────────────────────────────────────────────────────
// AI-style call extraction engine.
// Takes a raw call transcript and returns structured, confidence-scored
// findings — promises, execution-debt behaviors, retention risk, life events,
// and communication preference. Deterministic and explainable (every finding
// carries the exact source span), and swappable: in production this same
// interface is backed by an LLM with a JSON schema + the ISL playbook as
// context. Here it runs on transparent linguistic rules so it works on ANY new
// transcript the moment it arrives — no seeding required.
// ─────────────────────────────────────────────────────────────────────────────

const round = (n) => Math.round(n * 100) / 100;
const clamp = (n) => Math.max(0, Math.min(0.99, n));

function sentences(text) {
  return String(text || "")
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// ── Promises ─────────────────────────────────────────────────────────────────

const COMMIT = /\b(i['’]?ll|i will|i'?m going to|we['’]?ll|let me|you['’]?ll (?:have|get)|i can (?:send|get|have))\b/i;
const ACTION = /\b(send|email|shoot (?:you )?over|get (?:you|that|it)|have (?:that|it|the)|confirm|call (?:you )?back|follow up|schedule|put together|write up|circle back)\b/i;
const TIME = /\b(?:by|before|at)\s+((?:\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?(?:\s*o['’]?clock)?)|noon|tonight|today|tomorrow(?:\s+(?:morning|afternoon|at\s+\d{1,2}))?|end of (?:the )?day|eod|this (?:afternoon|evening|week))\b/i;

function extractPromises(sents) {
  const out = [];
  for (const s of sents) {
    if (COMMIT.test(s) && ACTION.test(s)) {
      const t = s.match(TIME);
      const dueAt = t ? normalizeTime(t[1]) : null;
      let conf = 0.68;
      if (t) conf += 0.22;
      if (/\b(quote|bundle|policy|deductible|confirmation|comparison|documents?)\b/i.test(s)) conf += 0.07;
      if (/\bi promise\b/i.test(s)) conf += 0.03;
      out.push({
        text: summarizeCommitment(s),
        dueAt: dueAt || "No explicit deadline",
        hasDeadline: !!t,
        sourceQuote: `“${s.replace(/\s+/g, " ")}”`,
        confidence: round(clamp(conf)),
      });
    }
  }
  return out;
}

function normalizeTime(raw) {
  const s = raw.trim().toLowerCase();
  if (/^\d/.test(s) && !/[ap]\.?m/.test(s) && !/o'?clock/.test(s)) return s; // bare number, leave
  return s
    .replace(/\bo'?clock\b/, ":00")
    .replace(/\s+/g, " ")
    .replace(/(\d)(am|pm)/, "$1 $2");
}
function summarizeCommitment(s) {
  const m = s.match(/\b(send|email|confirm|call (?:you )?back|schedule|follow up|get (?:you )?the [\w ]+?)\b[\w ]*/i);
  const obj = s.match(/\b(quote|bundle|comparison|policy|deductible|confirmation|documents?|appointment|e-?sign link)\b/i);
  const verb = m ? m[0].replace(/\s+/g, " ").trim() : "Follow up";
  return obj ? `${cap(verb)}${obj[0] && !verb.toLowerCase().includes(obj[0].toLowerCase()) ? " (" + obj[0] + ")" : ""}` : cap(verb);
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ── Execution-debt behaviors (Direct Close After Cost Presentation) ──────────

const COST_CONTEXT = /\b(that['’]?s (?:where|what) (?:the|it) (?:bundle|premium|price|rate|cost)|comes? (?:out|to)|monthly|per month|premium is|that['’]?s the (?:number|total)|so the price)\b/i;
const VAGUE_FOLLOWUP = [
  /\bi['’]?ll send (?:that|it|everything|the quote) (?:over|out)?\b.*\b(?:take a look|when you|and you can)\b/i,
  /\btake a look (?:when you|and let me know|after)\b/i,
  /\blet me know if you have any questions\b/i,
  /\bno rush\b.*\b(?:whenever you|give me a call)\b/i,
  /\bwhenever you['’]?re ready\b/i,
  /\bi['’]?ll email (?:everything|it|that)\b(?:.*\btonight\b)?/i,
];
const DIRECT_CLOSE = [
  /\bwould you like to (?:move forward|get started|proceed)\b/i,
  /\bare you comfortable (?:getting|moving) (?:this|forward)\b/i,
  /\blet['’]?s (?:lock this in|get this started|move forward)\b/i,
  /\bcan i (?:take payment|get the first payment|set you up)\b/i,
  /\bi['’]?ll send the e-?sign link (?:while we|right now)\b/i,
];

function extractDirectClose(sents, fullText) {
  const costPresented = COST_CONTEXT.test(fullText);
  for (const s of sents) {
    if (DIRECT_CLOSE.some((re) => re.test(s))) {
      return {
        behaviorKey: "direct_close_after_cost",
        direction: "SUCCESS",
        expected: "After the cost presentation, ask for the sale or set a specific next step.",
        observed: "Producer asked for the sale / set a specific next step.",
        missingElement: null,
        sourceQuote: `“${s}”`,
        confidence: round(clamp(costPresented ? 0.93 : 0.82)),
        playbookVersion: "Direct Close After Cost Presentation v2.1",
      };
    }
  }
  for (const s of sents) {
    if (VAGUE_FOLLOWUP.some((re) => re.test(s))) {
      return {
        behaviorKey: "direct_close_after_cost",
        direction: "GAP",
        expected: "Ask for the sale, or set a specific next action with an owner and a deadline.",
        observed: "Cost presented, then a vague hand-off. No ask, no owner, no deadline.",
        missingElement: "Direct close · specific next step",
        sourceQuote: `“${s}”`,
        confidence: round(clamp(costPresented ? 0.94 : 0.85)),
        playbookVersion: "Direct Close After Cost Presentation v2.1",
      };
    }
  }
  return null;
}

// ── Retention risk ───────────────────────────────────────────────────────────

const RETENTION = [
  { re: /\b(?:another company|someone else|competitor|geico|progressive|state farm)\b.*\b(?:quoted|cheaper|lower|less)\b/i, w: 0.9, label: "Competitor quoted lower" },
  { re: /\bmy (?:rate|premium|bill)\b.*\b(?:went up|increased|jumped|higher)\b/i, w: 0.82, label: "Rate-increase frustration" },
  { re: /\b(?:might|thinking (?:about|of)|going to|want to)\b.*\bcancel\b/i, w: 0.88, label: "Cancellation intent" },
  { re: /\b(?:no one|nobody)\b.*\b(?:got back|called|followed up)\b/i, w: 0.8, label: "Service neglect" },
  { re: /\b(?:frustrated|fed up|not happy|disappointed)\b/i, w: 0.74, label: "Negative sentiment" },
];
function extractRetention(sents) {
  const out = [];
  for (const s of sents) {
    for (const r of RETENTION) {
      if (r.re.test(s)) out.push({ label: r.label, sourceQuote: `“${s}”`, confidence: round(clamp(r.w)) });
    }
  }
  return out;
}

// ── Life events ──────────────────────────────────────────────────────────────

const LIFE = [
  { re: /\b(?:bought|buying|closing on|new)\s+(?:a\s+)?(?:house|home)\b/i, type: "New home", op: "Home + Umbrella review" },
  { re: /\b(?:teen|teenage|16|new)\s+driver\b|\bmy (?:son|daughter) (?:just )?(?:got|is getting) (?:their|a) license\b/i, type: "Teen driver", op: "Auto re-rate" },
  { re: /\b(?:new baby|expecting|pregnan|had a (?:son|daughter|baby)|newborn)\b/i, type: "New baby", op: "Life review" },
  { re: /\b(?:started|starting|opened|new)\s+(?:a\s+)?(?:business|company|llc)\b/i, type: "New business", op: "Business / GL review" },
  { re: /\b(?:getting married|got married|wedding|engaged)\b/i, type: "Marriage", op: "Bundle + Life review" },
  { re: /\b(?:new|bought a|just got a)\s+(?:car|vehicle|truck)\b/i, type: "New vehicle", op: "Auto endorsement" },
  { re: /\b(?:moving|relocat|moved)\s+(?:to|out)\b/i, type: "Move", op: "Policy transfer review" },
];
function extractLifeEvents(sents) {
  const out = [];
  for (const s of sents) {
    for (const l of LIFE) {
      if (l.re.test(s)) out.push({ type: l.type, opportunity: l.op, sourceQuote: `“${s}”`, confidence: round(clamp(0.8)) });
    }
  }
  return out;
}

// ── Communication preference ─────────────────────────────────────────────────

function extractPreference(fullText) {
  const fatigued = /\b(?:tired of|sick of|so many|too many|another long)\b.*\bcalls?\b/i.test(fullText) || /\bdon['’]?t (?:call|keep calling)\b/i.test(fullText);
  let channel = null;
  if (/\b(?:text me|prefer(?:s)? text|by text|shoot me a text)\b/i.test(fullText)) channel = "TEXT";
  else if (/\b(?:email me|prefer(?:s)? email|by email|send.*email)\b/i.test(fullText)) channel = "EMAIL";
  else if (/\b(?:call me|give me a call|by phone)\b/i.test(fullText) && !fatigued) channel = "CALL";
  if (!channel && !fatigued) return null;
  return {
    channel: channel || "TEXT",
    note: fatigued ? "Fatigued by repeated long calls — keep it short; prefer async." : `Prefers ${(channel || "text").toLowerCase()}.`,
    confidence: round(clamp(channel ? 0.86 : 0.7)),
  };
}

// ── The 6-Step One Call Close scorecard ─────────────────────────────────────
// Grades a call against ISL's full framework so nothing in the call is missed —
// each of the six steps scored PRESENT / PARTIAL / MISSING with its evidence,
// producing an overall call grade (0–100), the way CallJoyna grades a call.

const STEP_DEFS = [
  { key: "hook", name: "The Hook", weight: 10,
    present: [/\b(thanks for (calling|reaching out)|my name is|this is \w+ (from|with)|reason for (your call|calling)|how can i help|help you (get|with|find)|ask you a (few|couple) (quick )?questions)\b/i],
    partial: [/\b(hi|hello|good (morning|afternoon|evening)|thank you for)\b/i] },
  { key: "value", name: "Building Value vs Price", weight: 20,
    present: [/\b(coverage|protect(s|ion|ed)?|peace of mind|what (you get|that includes|that covers)|difference between|not just (the )?price|the value|make sure you'?re covered|in the event (of|that)|if something happens)\b/i],
    partial: [/\b(deductible|limits?|your policy|included)\b/i] },
  { key: "multiline", name: "Multi-Lining", weight: 15,
    present: [/\b(bundle|home and auto|auto and (home|renters)|multi-?lin(e|ing)|add (your |on )?(home|renters|umbrella|auto|life)|do you (own|rent)|package (it|them|these)|combine (your|these)|both ways)\b/i],
    partial: [/\b(umbrella|renters|homeowners|life policy)\b/i] },
  { key: "cost", name: "Cost Presentation", weight: 15,
    present: [/\b(comes (out )?to|per month|monthly|premium (is|comes|lands)|that'?s (going to be|about|where)|total (of|comes)|\$\s?\d)\b/i],
    partial: [/\b(price|the cost|your rate|how much)\b/i] },
  { key: "ask", name: "Asking for the Sale", weight: 25,
    present: [/\b(would you like to (move forward|get started|proceed)|are you comfortable (getting|moving)|ready to (get started|move forward)|let'?s (lock this in|get (this |you )?started)|can i (take (the )?payment|get the first payment|set you up)|get this (started|going) today|want to (get|move) (started|forward))\b/i],
    partial: [/\b(what do you think|let me know if|if you have any questions|take a look)\b/i] },
  { key: "wrap", name: "Wrap-Up + Onboarding", weight: 15,
    present: [/\b(onboarding|schedule (a|your|the|an) (call|appointment|time)|effective date|welcome (aboard|to the)|i'?ll set you up|next step is|who do you know|refer(ral| someone)|(google )?review)\b/i],
    partial: [/\b(i'?ll (send|email|follow up)|talk (soon|to you)|reach out)\b/i] },
];

function scoreOneCallClose(text) {
  const sents = sentences(text);
  const steps = STEP_DEFS.map((d) => {
    const present = d.present.some((re) => re.test(text));
    const partial = !present && d.partial.some((re) => re.test(text));
    const state = present ? "PRESENT" : partial ? "PARTIAL" : "MISSING";
    const score = present ? d.weight : partial ? Math.round(d.weight * 0.5) : 0;
    let evidence = null;
    const pool = present ? d.present : partial ? d.partial : [];
    for (const re of pool) {
      const m = sents.find((s) => re.test(s));
      if (m) { evidence = `“${m}”`; break; }
    }
    return { key: d.key, name: d.name, weight: d.weight, state, score, evidence };
  });
  const grade = steps.reduce((s, x) => s + x.score, 0);
  return { grade, steps };
}

// ── Summary ──────────────────────────────────────────────────────────────────

function buildSummary({ promises, directClose, retention, lifeEvents, preference }) {
  const bits = [];
  if (promises.length) bits.push(`${promises.length} promise${promises.length > 1 ? "s" : ""} captured`);
  if (directClose) bits.push(directClose.direction === "GAP" ? "direct-close gap detected" : "direct close verified");
  if (retention.length) bits.push(`${retention.length} retention signal${retention.length > 1 ? "s" : ""}`);
  if (lifeEvents.length) bits.push(`${lifeEvents.length} life-event opportunit${lifeEvents.length > 1 ? "ies" : "y"}`);
  if (preference) bits.push(`preference: ${preference.channel.toLowerCase()}`);
  return bits.length ? cap(bits.join(" · ")) : "No actionable signals extracted.";
}

// ── Public entry ─────────────────────────────────────────────────────────────

export function analyzeTranscript(text) {
  const sents = sentences(text);
  const promises = extractPromises(sents);
  const directClose = extractDirectClose(sents, text);
  const retention = extractRetention(sents);
  const lifeEvents = extractLifeEvents(sents);
  const preference = extractPreference(text);
  const findings = directClose ? [directClose] : [];
  const scorecard = scoreOneCallClose(text);
  return {
    method: "heuristic-rules", // honest: transparent linguistic rules, not a model. Swap for an LLM behind this same shape.
    promises,
    findings,
    retentionRisks: retention,
    lifeEvents,
    preference,
    scorecard,
    callGrade: scorecard.grade,
    summary: buildSummary({ promises, directClose, retention, lifeEvents, preference }),
    signalCount: promises.length + findings.length + retention.length + lifeEvents.length + (preference ? 1 : 0),
  };
}
