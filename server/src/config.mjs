// ─────────────────────────────────────────────────────────────────────────────
// Data-mode config. Cleanly separates the two ways this backend runs:
//
//   DEMO — the seeded Cherchenko story (Sarah/Elizabeth/Natalie). What you show
//          in a 5-minute walkthrough. Fully populated on boot.
//
//   LIVE — starts from the org skeleton only (agency, users, producers,
//          playbooks). Clients, promises, evidence and execution debt are built
//          entirely from real CallJoyna transcripts as they're ingested — so an
//          agency can point it at their own data and watch it fill in.
//
// Set with  DATA_MODE=live  (env), or switch at runtime via POST /admin/mode.
// ─────────────────────────────────────────────────────────────────────────────

export const DATA_MODE = (process.env.DATA_MODE || "demo").toLowerCase() === "live" ? "live" : "demo";

export const MODE_META = {
  demo: {
    label: "Demo data",
    description: "Seeded Cherchenko story — the guided walkthrough.",
    preseeded: true,
  },
  live: {
    label: "Live data",
    description: "Org skeleton only — records build from ingested transcripts.",
    preseeded: false,
  },
};
