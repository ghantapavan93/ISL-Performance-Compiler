// ─────────────────────────────────────────────────────────────────────────────
// Free, self-hostable AI provider — Ollama. No paid API, no keys, no vendor.
//
// Runs anywhere you can run Ollama: a local box, a VMware/VM guest, or any cloud
// instance. Pulls open models (llama3.1 / qwen2.5 for generation, nomic-embed-text
// for embeddings). Talks plain HTTP via Node's built-in fetch — zero npm deps.
//
// Activation is opt-in and safe: only when AI=ollama AND the server is reachable.
// Otherwise every call short-circuits instantly (no network, no latency) and the
// RAG engine uses its deterministic offline path — so the test/demo suites stay
// hermetic and the app still works with nothing installed.
//
//   AI=ollama OLLAMA_URL=http://localhost:11434 \
//   OLLAMA_MODEL=llama3.1 OLLAMA_EMBED_MODEL=nomic-embed-text  node src/server.mjs
// ─────────────────────────────────────────────────────────────────────────────

const ENABLED = process.env.AI === "ollama";
const URL = (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/$/, "");
const CHAT_MODEL = process.env.OLLAMA_MODEL || "llama3.1";
const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";
const TIMEOUT = Number(process.env.OLLAMA_TIMEOUT_MS || 25000);

let _probe = null; // cached Promise<boolean> so we probe the server at most once

async function fetchWithTimeout(url, opts, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ac.signal }); }
  finally { clearTimeout(t); }
}

// Is a free local model actually reachable right now? Cached for the process.
export function isAiReady() {
  if (!ENABLED) return Promise.resolve(false);
  if (!_probe) {
    _probe = fetchWithTimeout(`${URL}/api/tags`, {}, 1500)
      .then((r) => r.ok)
      .catch(() => false);
  }
  return _probe;
}

export function aiInfo() {
  return { enabled: ENABLED, provider: ENABLED ? "ollama" : "none", chatModel: CHAT_MODEL, embedModel: EMBED_MODEL, url: ENABLED ? URL : null };
}

// Embed one or more texts → vectors (null if unavailable, so callers fall back).
export async function embed(texts) {
  if (!(await isAiReady())) return null;
  try {
    const out = [];
    for (const prompt of texts) {
      const r = await fetchWithTimeout(`${URL}/api/embeddings`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: EMBED_MODEL, prompt }),
      }, TIMEOUT);
      if (!r.ok) return null;
      const j = await r.json();
      if (!Array.isArray(j.embedding)) return null;
      out.push(j.embedding);
    }
    return out;
  } catch { return null; }
}

// Grounded generation over the retrieved context (null if unavailable → fallback).
export async function generate({ system, prompt }) {
  if (!(await isAiReady())) return null;
  try {
    const r = await fetchWithTimeout(`${URL}/api/chat`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: CHAT_MODEL, stream: false,
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        options: { temperature: 0.2 },
      }),
    }, TIMEOUT);
    if (!r.ok) return null;
    const j = await r.json();
    const text = j?.message?.content?.trim();
    return text || null;
  } catch { return null; }
}
