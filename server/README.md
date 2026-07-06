# ISL Performance Compiler — Backend

A **runnable** Node.js + GraphQL backend that implements every technical behavior the
prototype demonstrates. Not just SDL — real resolvers, tenant scoping, RBAC, an idempotent
CallJoyna webhook, a retry/replay job engine, and an append-only audit log.

- `schema.sql` — the production PostgreSQL schema (tenant `agency_id` + RLS, unique idempotency indexes, append-only audit).
- `schema.graphql` — the full GraphQL SDL (design reference).
- `src/` — the **executable** implementation (in-memory store standing in for PostgreSQL, zero build).
- `src/extractor.mjs` — the **AI-style call extraction engine**: turns any transcript into confidence-scored promises, execution-debt behaviors, retention risk, life events and preference. Transparent linguistic rules today; drop-in swappable for an LLM behind the same interface.
- `src/config.mjs` — **demo vs live** data modes.

## Storage — in-memory or real PostgreSQL

Default is a fast in-memory store (keeps the demo + tests deterministic and offline). For **real
PostgreSQL** — tenant-scoped tables (jsonb document rows + a normalized `audit_event` table),
write-through on every mutation, hydrated on boot so state survives a restart:

```bash
npm run db:up                                                    # Postgres 16 via Docker on :5433
DB=postgres DATABASE_URL=postgres://isl:isl@localhost:5433/isl npm run dev
# or the shortcut:  npm run dev:pg
```

Verify it's really relational:
```bash
docker exec isl-postgres psql -U isl -d isl -c "\dt"
docker exec isl-postgres psql -U isl -d isl -c \
  "select data->>'clientName', status from agency_promise where status='OVERDUE';"
docker exec isl-postgres psql -U isl -d isl -c \
  "select action, count(*) from audit_event group by action order by count desc;"
```
All 23 use cases pass against Postgres mode (`API_URL=http://localhost:4001 npm run demo`), and an
approved finding survives a full server restart (the boot log shows `PostgreSQL (hydrated, N clients)`).

## Data modes — real vs demo

```bash
npm run dev                  # DEMO: the seeded Cherchenko story (default)
DATA_MODE=live npm run dev   # LIVE: org skeleton only — records build from ingested transcripts
```

Switch at runtime (owner only): `setDataMode(mode: "live" | "demo")`. **Live mode** starts with no
clients/promises/evidence — an agency points it at their own CallJoyna transcripts and watches
capsules, promises and execution debt build themselves. `dataMode` query reports the current mode + counts.

## Test with NEW data (the extractor)

Send a transcript and get structured findings back — works on any call, no seeding:

```bash
curl -s localhost:4000/graphql -H 'content-type: application/json' -H 'x-user-id: usr_natalie' \
  -d '{"query":"mutation($t:String!){ ingestCallJoynaEvent(input:{eventType:\"calljoyna.call.analyzed\",eventId:\"e1\",idempotencyKey:\"e1:x\",clientName:\"Jane Doe\",producerName:\"Sarah\",transcript:$t}){ extraction{ summary promises{text dueAt confidence} findings{direction missingElement confidence} retentionRisks{label confidence} lifeEvents{type opportunity} preference{channel} } } }","variables":{"t":"Thats 240 a month. Ill send that over, take a look. Another company quoted me lower. We just bought a new house. Text me, Im tired of long calls. Ill email the comparison by 4pm."}}'
```

The React **Ops Console** exposes this as the *Transcript Lab* — paste any call, watch the AI extract it live.

## Run

```bash
cd server
npm install
npm run dev      # → http://localhost:4000/graphql (GraphiQL), /events/calljoyna, /health
```

Then, in another terminal:

```bash
npm run demo     # 23 end-to-end use cases against the live server, pass/fail per line
npm test         # 10 extractor unit tests (node --test), incl. false-positive guards
```

## Auth / roles

Send an `x-user-id` header to act as a role: `usr_vlad` (OWNER), `usr_natalie` (TEAM_LEAD),
`usr_sarah` (PRODUCER). RBAC is enforced in resolvers; tenant scoping is enforced on every read.

## Use cases (all covered by `npm run demo`)

| # | Capability | How it's proven |
|---|---|---|
| 1 | GraphQL API layer | `agencyCommandCenter` aggregate resolves cards |
| 2 | RBAC | a PRODUCER is blocked from approving evidence (`FORBIDDEN`) |
| 3 | Human approval | a TEAM_LEAD approves an evidence finding |
| 4 | Tenant isolation | cross-tenant read is denied |
| 5 | Idempotent sprint creation | approving twice on the same key never duplicates |
| 6 | Promise ledger | fulfill with proof, verified by a human |
| 7 | Verification correction | manager override replaces the AI state |
| 8 | Versioned playbooks | OWNER publishes v2.2, prior version auto-deprecates (TEAM_LEAD is blocked) |
| 9 | CallJoyna ingestion | a fresh webhook event processes to SUCCEEDED |
| 10 | Idempotent ingestion | a duplicate delivery is parked (`DUPLICATE_SKIPPED`) |
| 11 | Retry | a timing-out event retries with backoff, then FAILS |
| 12 | Safe replay | replaying the failed job recovers it with **no duplicate sprint** |
| 13 | Audit trail | AI + human + system decisions recorded, append-only |
| 14 | AI extraction | a fresh transcript → promise + gap + risk + life event + preference, all scored |
| 15 | Data mode | reports the current mode + live counts |
| 16 | RBAC | only an OWNER may switch data mode |
| 17 | Live mode | starts empty, then records build from an ingested transcript |
| 18 | Restore | switching back to demo restores the seed |
| 19 | Auth | a **missing** user id is UNAUTHENTICATED — no privileged fallback |
| 20 | Auth | an **unknown** user id resolves to a null viewer |
| 21 | Idempotency | the **key** is the dedup boundary (not just eventId) |
| 22 | Demo isolation | a transcript ingest never pollutes the seeded story |
| 23 | Playbook publish | owner publishes a new version, prior auto-deprecates |

## Auth (dev stub — honest about it)

Auth is a **labelled dev stand-in**: the `x-user-id` header selects the viewer. A **missing or unknown**
id yields a null viewer and every resolver (except `viewer`) throws `UNAUTHENTICATED` — it does **not**
silently grant a privileged default. In production this header is replaced by a verified JWT/session.

## Try it by hand (curl)

```bash
# Health
curl localhost:4000/health

# Command center as the owner
curl -s localhost:4000/graphql -H 'content-type: application/json' -H 'x-user-id: usr_vlad' \
  -d '{"query":"{ agencyCommandCenter(agencyId:\"agy_cherchenko_demo\"){ failedJobCount executionDebtCards{ producerName urgency } } }"}'

# Fire a real CallJoyna event
curl -s -XPOST localhost:4000/events/calljoyna -H 'content-type: application/json' \
  -d '{"eventId":"evt_demo_1","idempotencyKey":"evt_demo_1:capsule"}'

# Send it again → parked idempotently, no new job
curl -s -XPOST localhost:4000/events/calljoyna -H 'content-type: application/json' \
  -d '{"eventId":"evt_demo_1","idempotencyKey":"evt_demo_1:capsule"}'

# Force a failure → retry → FAILED
curl -s -XPOST localhost:4000/events/calljoyna -H 'content-type: application/json' \
  -d '{"eventId":"evt_demo_2","idempotencyKey":"evt_demo_2:x","forceFail":true}'

# Replay the seeded failed job (TEAM_LEAD) → recovered, sprint count unchanged
curl -s localhost:4000/graphql -H 'content-type: application/json' -H 'x-user-id: usr_natalie' \
  -d '{"query":"mutation{ replayProcessingJob(jobId:\"job_9d41\"){ status attempts } }"}'
```

## Frontend integration

The React app runs fully offline on its seeded store by default. When this server is up, the
**Ops & Reliability Console** auto-detects it (`/health`) and its *Live backend* panel fires real
webhook events against it. To point the whole app at the API, set `VITE_API_URL=http://localhost:4000`
and use the helpers in `app/src/lib/api.ts`.
