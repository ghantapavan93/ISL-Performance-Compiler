// Unit test for live-mode persistence. Run: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const STATE_FILE = fileURLToPath(new URL("../.data/live-state.json", import.meta.url));
after(() => { try { rmSync(STATE_FILE); } catch { /* ok */ } });

test("live state round-trips through disk when PERSIST=1", async () => {
  process.env.PERSIST = "1";
  // fresh module eval so PERSIST is read after we set it
  const { saveState, loadState } = await import(`../src/persist.mjs?ts=${Date.now()}`);

  const db = {
    clients: [{ id: "cli_x", name: "Persisted Client" }],
    promises: [{ id: "prm_x", text: "kept across restart" }],
    evidence: [], debts: [], sprints: [], windows: [], outcomes: [], jobs: [], audit: [],
    sprintCreationCount: 3,
    _sprintByKey: new Map([["k1", "spr_1"]]),
    _processedKeys: new Set(["k1"]),
    _processedEvents: new Set(["e1"]),
  };

  saveState(db);
  const restored = loadState();

  assert.equal(restored.clients[0].name, "Persisted Client");
  assert.equal(restored.promises[0].text, "kept across restart");
  assert.equal(restored.sprintCreationCount, 3);
  assert.deepEqual(restored.sprintByKey, [["k1", "spr_1"]]);
  assert.deepEqual(restored.processedKeys, ["k1"]);
});

test("persistence is a no-op when PERSIST is off", async () => {
  delete process.env.PERSIST;
  const { saveState, loadState } = await import(`../src/persist.mjs?ts=${Date.now()}`);
  saveState({ clients: [{ id: "should_not_write" }], _sprintByKey: new Map(), _processedKeys: new Set(), _processedEvents: new Set() });
  assert.equal(loadState(), null);
});
