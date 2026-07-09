// ─────────────────────────────────────────────────────────────────────────────
// PostgreSQL repository. Real relational storage behind the same store — enabled
// with DB=postgres (+ DATABASE_URL). The in-memory working set stays the read
// path (a write-through cache), Postgres is the durable source of truth: hydrated
// on boot, upserted on every audited mutation. Default (no DB env) = pure memory,
// so the test suite and demo stay deterministic and offline.
// ─────────────────────────────────────────────────────────────────────────────

import pg from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Tenant isolation note: this repo scopes every row by agency_id in application
// code (the in-memory working set enforces it via `scoped()` in store.mjs). If
// this moves to Postgres Row-Level Security for engine-level isolation, heed the
// documented footguns: table owners/superusers bypass RLS unless
// `ALTER TABLE … FORCE ROW LEVEL SECURITY` is set and the app connects as a
// non-owner role; and under connection pooling a plain `SET app.tenant` leaks
// context to the next request — use `SET LOCAL` inside a transaction. (The
// per-session `current_setting` tenant-context pattern was refuted in research
// and should not be treated as pooling-safe without independent verification.)
export const DB_MODE = process.env.DB === "postgres";
const CONN = process.env.DATABASE_URL || "postgres://isl:isl@localhost:5433/isl";
// Hosted Postgres (Neon, Render, Supabase…) requires TLS; local Docker does not.
const needsSsl = /neon\.tech|sslmode=require|render\.com|supabase/.test(CONN) || process.env.PGSSL === "1";
const pool = DB_MODE
  ? new pg.Pool({ connectionString: CONN, max: 6, ssl: needsSsl ? { rejectUnauthorized: false } : false })
  : null;

// collection key → { table, scalar columns extracted alongside the jsonb payload }
const TABLES = [
  { key: "agencies", table: "agency", cols: [] },
  { key: "users", table: "app_user", cols: [] },
  { key: "producers", table: "producer", cols: [] },
  { key: "clients", table: "client", cols: [["stage", (r) => r.stage]] },
  { key: "promises", table: "agency_promise", cols: [["status", (r) => r.status]] },
  { key: "evidence", table: "evidence_span", cols: [["approval_state", (r) => r.approvalState]] },
  { key: "debts", table: "execution_debt", cols: [["status", (r) => r.status]] },
  { key: "sprints", table: "execution_sprint", cols: [["status", (r) => r.status], ["idempotency_key", (r) => r.idempotencyKey]] },
  { key: "windows", table: "verification_window", cols: [] },
  { key: "outcomes", table: "outcome_snapshot", cols: [] },
  { key: "playbooks", table: "playbook", cols: [["current_version", (r) => r.currentVersion]] },
  { key: "jobs", table: "processing_job", cols: [["status", (r) => r.status], ["event_id", (r) => r.eventId], ["idempotency_key", (r) => r.idempotencyKey]] },
  { key: "dailyStats", table: "daily_stat", cols: [["producer_id", (r) => r.producerId], ["stat_date", (r) => r.date]] },
  { key: "sopVideos", table: "sop_video", cols: [["watched", (r) => r.watched]] },
  { key: "leads", table: "lead", cols: [["stage", (r) => r.stage]] },
  { key: "renewals", table: "renewal", cols: [["risk_level", (r) => r.riskLevel], ["saved", (r) => r.saved]] },
  { key: "crossSell", table: "cross_sell", cols: [] },
];

export async function ensureSchema() {
  const sql = readFileSync(fileURLToPath(new URL("../db/init.sql", import.meta.url)), "utf8");
  await pool.query(sql);
}

export async function isEmpty() {
  const { rows } = await pool.query("select count(*)::int as n from agency");
  return rows[0].n === 0;
}

// Upsert one collection's rows in a single multi-row statement.
async function upsertCollection(spec, rows) {
  if (!rows.length) return;
  const colNames = spec.cols.map((c) => c[0]);
  const perRow = 2 + colNames.length + 1; // id, agency_id, ...scalars, data
  const values = [];
  const tuples = rows.map((r, i) => {
    const base = i * perRow;
    values.push(r.id, r.agencyId ?? r.id, ...spec.cols.map((c) => c[1](r)), JSON.stringify(r));
    const ph = Array.from({ length: perRow }, (_, k) => `$${base + k + 1}`);
    return `(${ph.join(",")})`;
  });
  const colList = ["id", "agency_id", ...colNames, "data"].join(", ");
  const updates = ["agency_id", ...colNames, "data"].map((c) => `${c}=excluded.${c}`).join(", ");
  await pool.query(
    `insert into ${spec.table} (${colList}) values ${tuples.join(",")} on conflict (id) do update set ${updates}`,
    values,
  );
}

async function upsertAudit(events) {
  if (!events.length) return;
  const values = [];
  const tuples = events.map((e, i) => {
    const b = i * 11;
    values.push(e.id, e.agencyId, e.at, e.actor, e.actorType, e.action, e.target, e.detail ?? null, e.seq ?? null, e.prevHash ?? null, e.hash ?? null);
    return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8},$${b + 9},$${b + 10},$${b + 11})`;
  });
  // Audit rows are immutable once written — the hash chain is the source of truth,
  // so a redelivered id must never overwrite (do nothing on conflict).
  await pool.query(
    `insert into audit_event (id, agency_id, at, actor, actor_type, action, target, detail, seq, prev_hash, hash) values ${tuples.join(",")} on conflict (id) do nothing`,
    values,
  );
}

export async function seedAll(db) {
  for (const spec of TABLES) await upsertCollection(spec, db[spec.key]);
  await upsertAudit(db.audit);
  await pool.query(
    "insert into meta (key, value) values ('sprintCreationCount', $1) on conflict (key) do update set value = excluded.value",
    [JSON.stringify(db.sprintCreationCount)],
  );
}

export async function hydrateInto(db) {
  for (const spec of TABLES) {
    const { rows } = await pool.query(`select data from ${spec.table}`);
    db[spec.key] = rows.map((r) => r.data);
  }
  const audit = await pool.query("select id, agency_id, at, actor, actor_type, action, target, detail, seq, prev_hash, hash from audit_event order by seq");
  db.audit = audit.rows
    .map((r) => ({ id: r.id, agencyId: r.agency_id, at: r.at, actor: r.actor, actorType: r.actor_type, action: r.action, target: r.target, detail: r.detail, seq: r.seq, prevHash: r.prev_hash, hash: r.hash }))
    .reverse(); // newest-first working order
  // Rebuild the tamper-evident chain head per agency from the durable rows.
  db._auditChain = new Map();
  for (const e of db.audit) {
    const head = db._auditChain.get(e.agencyId);
    if (!head || (e.seq ?? 0) > head.seq) db._auditChain.set(e.agencyId, { seq: e.seq ?? 0, prevHash: e.hash ?? "" });
  }
  // Rebuild idempotency registries from the durable rows.
  db._sprintByKey = new Map(db.sprints.map((s) => [s.idempotencyKey, s.id]));
  db._processedKeys = new Set([...db.jobs.map((j) => j.idempotencyKey), ...db.sprints.map((s) => s.idempotencyKey)]);
  db._processedEvents = new Set(db.jobs.map((j) => j.eventId));
  const meta = await pool.query("select value from meta where key = 'sprintCreationCount'");
  db.sprintCreationCount = meta.rows[0]?.value ?? db.sprints.length;
}

// Debounced write-through — coalesces the burst of audits in one mutation.
let timer = null;
let pending = null;
export function schedulePersist(db) {
  if (!DB_MODE) return;
  pending = db;
  if (timer) return;
  timer = setTimeout(async () => {
    const target = pending;
    timer = null;
    pending = null;
    try {
      const client = await pool.connect();
      try {
        await client.query("begin");
        for (const spec of TABLES) await upsertCollection(spec, target[spec.key]);
        await upsertAudit(target.audit);
        await client.query(
          "insert into meta (key, value) values ('sprintCreationCount', $1) on conflict (key) do update set value = excluded.value",
          [JSON.stringify(target.sprintCreationCount)],
        );
        await client.query("commit");
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    } catch (e) {
      console.error("persist failed:", e.message);
    }
  }, 120);
}

// Reseeding (demo↔live) restarts the in-memory audit generation at seq 1. In DB
// mode the durable rows must be cleared too, otherwise a later hydrate would
// interleave rows from multiple generations sharing seq values and the chain
// would falsely read as tampered. Called by reseed(); no-op in memory mode.
export async function clearAudit(agencyId) {
  if (!DB_MODE) return;
  await pool.query("delete from audit_event where agency_id = $1", [agencyId]);
}

export async function closePool() {
  if (pool) await pool.end();
}
