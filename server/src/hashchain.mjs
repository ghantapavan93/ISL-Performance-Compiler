// ─────────────────────────────────────────────────────────────────────────────
// Tamper-evident audit chain.
//
// The audit log is append-only, but append-only alone does not prove nobody
// edited a past row. This adds a per-organization cryptographic HASH CHAIN: each
// entry carries a monotonic seq, the previous entry's hash, and its own hash
// computed over (its semantic content + the previous hash). Editing any past
// field changes that entry's hash, which no longer matches the prevHash stored
// on the next entry — so tampering CASCADES and is detectable by re-walking the
// chain. (Pattern descends from Haber–Stornetta 1991 and RFC 6962 Certificate
// Transparency; see Google Trillian for a production Merkle-tree ledger.)
//
// Honest scope: this is tamper-EVIDENT, not immutable. True immutability needs
// external anchoring (WORM/S3 Object Lock, RFC 3161 timestamping, or a
// transparency log). That is deliberately out of scope here and labelled as such.
// ─────────────────────────────────────────────────────────────────────────────

import { createHash } from "node:crypto";

// Deterministic canonical JSON — stable key order so the hash is reproducible
// regardless of property insertion order.
function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}

// The material that is chained: the entry's semantic fields (NOT its own hash
// fields). Any later edit to any of these breaks the chain from here forward.
export function auditMaterial(e) {
  return {
    agencyId: e.agencyId, seq: e.seq, at: e.at,
    actor: e.actor, actorType: e.actorType,
    action: e.action, target: e.target, detail: e.detail ?? null,
  };
}

export function chainHash(prevHash, entry) {
  return createHash("sha256")
    .update(canonical(auditMaterial(entry)) + "|" + (prevHash || ""))
    .digest("hex");
}

// Walk a per-agency list in ascending seq order; confirm every link.
// Returns { ok, length, brokenAt } — brokenAt is the seq of the first bad entry.
export function verifyChain(eventsAsc) {
  let prev = "";
  for (let i = 0; i < eventsAsc.length; i++) {
    const e = eventsAsc[i];
    if ((e.prevHash || "") !== prev) return { ok: false, length: eventsAsc.length, brokenAt: e.seq ?? i };
    if (e.hash !== chainHash(prev, e)) return { ok: false, length: eventsAsc.length, brokenAt: e.seq ?? i };
    prev = e.hash;
  }
  return { ok: true, length: eventsAsc.length, brokenAt: null };
}
