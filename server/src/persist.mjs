// ─────────────────────────────────────────────────────────────────────────────
// Live-mode persistence. When PERSIST=1, the transactional collections built
// from ingested transcripts are written to disk so they survive a restart.
// Off by default (keeps the demo + test suite deterministic and ephemeral).
// In production this is PostgreSQL; here it's a single JSON snapshot.
// ─────────────────────────────────────────────────────────────────────────────

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const FILE = fileURLToPath(new URL("../.data/live-state.json", import.meta.url));
export const PERSIST = process.env.PERSIST === "1";

export function saveState(db) {
  if (!PERSIST) return;
  try {
    mkdirSync(dirname(FILE), { recursive: true });
    const snap = {
      clients: db.clients, promises: db.promises, evidence: db.evidence, debts: db.debts,
      sprints: db.sprints, windows: db.windows, outcomes: db.outcomes, jobs: db.jobs, audit: db.audit,
      sprintCreationCount: db.sprintCreationCount,
      sprintByKey: [...db._sprintByKey.entries()],
      processedKeys: [...db._processedKeys],
      processedEvents: [...db._processedEvents],
    };
    writeFileSync(FILE, JSON.stringify(snap));
  } catch {
    /* best-effort; never break a request on a persistence failure */
  }
}

export function loadState() {
  if (!PERSIST || !existsSync(FILE)) return null;
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return null;
  }
}
