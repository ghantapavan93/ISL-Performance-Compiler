// ─────────────────────────────────────────────────────────────────────────────
// HTTP server: GraphQL (Yoga + GraphiQL) + a real CallJoyna webhook + health.
// Auth: x-user-id header selects the viewer (RBAC role derived from it).
// ─────────────────────────────────────────────────────────────────────────────

import { createServer } from "node:http";
import { createYoga } from "graphql-yoga";
import { schema } from "./schema.mjs";
import { resolveViewer, ingestEvent, initDb } from "./store.mjs";

const PORT = process.env.PORT || 4000;
// Lock this to your Vercel URL in production via CORS_ORIGIN; "*" for local/demo.
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";

const yoga = createYoga({
  schema,
  graphqlEndpoint: "/graphql",
  cors: {
    origin: CORS_ORIGIN,
    allowedHeaders: ["content-type", "x-user-id"],
  },
  context: async ({ request }) => {
    // In production this is a verified JWT / session. Here: a header (dev stub).
    // A missing or unknown id yields a null viewer → resolvers throw
    // UNAUTHENTICATED. We do NOT silently grant a privileged default.
    const userId = request.headers.get("x-user-id");
    return { viewer: resolveViewer(userId) };
  },
  landingPage: false,
});

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": CORS_ORIGIN });
  res.end(JSON.stringify(body, null, 2));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Health
  if (url.pathname === "/health") {
    return json(res, 200, { ok: true, service: "isl-performance-compiler", storage: boot?.mode ?? "starting", ts: new Date().toISOString() });
  }

  // Mock CallJoyna webhook — the real ingestion surface.
  //   POST /events/calljoyna   { eventId, idempotencyKey, eventType?, forceFail? }
  // Duplicate deliveries (same eventId) are acknowledged idempotently.
  if (url.pathname === "/events/calljoyna") {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": CORS_ORIGIN, "access-control-allow-headers": "content-type" }); return res.end(); }
    if (req.method !== "POST") return json(res, 405, { error: "POST only" });
    const MAX_BODY = 256 * 1024; // 256 KB cap — transcripts are text, not media
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > MAX_BODY) return json(res, 413, { error: "payload too large (max 256 KB)" });
    }
    let payload;
    try { payload = raw ? JSON.parse(raw) : {}; } catch { return json(res, 400, { error: "invalid JSON" }); }
    const eventId = payload.eventId || url.searchParams.get("eventId") || `evt_cj_${Math.random().toString(36).slice(2, 8)}`;
    const idempotencyKey = payload.idempotencyKey || `${eventId}:auto`;
    const forceFail = payload.forceFail === true || url.searchParams.get("fail") === "1";
    const result = await ingestEvent({
      eventType: payload.eventType || "calljoyna.call.analyzed",
      eventId, idempotencyKey, payload, forceFail,
    });
    const code = result.status === "DUPLICATE_SKIPPED" ? 200 : result.status === "FAILED" ? 202 : 201;
    return json(res, code, {
      accepted: true,
      status: result.status,
      jobId: result.job?.id ?? null,
      attempts: result.job?.attempts ?? 0,
      idempotencyKey,
      note:
        result.status === "DUPLICATE_SKIPPED" ? "Duplicate delivery parked by idempotency — no side effects."
        : result.status === "FAILED" ? "Processing failed after retries — replay available via GraphQL replayProcessingJob."
        : "Event processed.",
    });
  }

  // GraphQL
  return yoga(req, res);
});

const boot = await initDb();

server.listen(PORT, () => {
  console.log(`\n  ISL Performance Compiler API`);
  console.log(`  ├─ Storage   ${boot.mode === "postgres" ? `PostgreSQL (${boot.seeded ? "seeded" : "hydrated"}, ${boot.clients} clients)` : "in-memory"}`);
  console.log(`  ├─ GraphQL   http://localhost:${PORT}/graphql   (GraphiQL in browser)`);
  console.log(`  ├─ Webhook   POST http://localhost:${PORT}/events/calljoyna`);
  console.log(`  └─ Health    http://localhost:${PORT}/health`);
  console.log(`\n  Auth: send  x-user-id: usr_vlad | usr_natalie | usr_sarah  to switch role.\n`);
});
