# ISL Performance Compiler

**Turn Insurance Sales Lab playbooks into verified agency execution.**

> CallJoyna captures the conversation. ISL teaches the behavior. Daily Stats show the result.
> **ISL Performance Compiler closes the loop** — by preserving client context, tracking promises,
> detecting execution debt, assigning the right sprint, verifying future calls, and showing
> whether the business outcome improved.

A premium full-stack SaaS prototype built as a **public product hypothesis** for Vlad Cherchenko's
agency operating system (Cherchenko Insurance Agency · Insurance Sales Lab · CallJoyna · Daily Stat
Tracker · SOP Video Vault). It is the **connective execution layer** — deliberately *not* a CallJoyna
clone, a CRM, a call summarizer, a training library, or an autonomous insurance advisor.

## Run it

```bash
# Frontend (works fully offline on seeded data)
cd app
npm install
npm run dev        # http://localhost:5173

# Backend (optional — the Ops Console auto-detects it and goes live)
cd ../server
npm install
npm run dev        # http://localhost:4000/graphql
npm run demo       # 14 backend use cases, pass/fail per line
```

The frontend runs standalone on seeded data; when the backend is up, **every operational screen**
connects to the live GraphQL API (each shows a "Live from API" badge) and falls back to the seed when
it's offline: Command Center, Client Continuity Capsule, Promise Ledger, Producer Diagnostic, Evidence
Board (live approve/reject), Sprint Builder (live idempotent approve), Verification Window, Outcome
Review, Playbook Compiler (live owner-only publish), the Audit Drawer, and the Ops Console (live
webhook + Transcript Lab). Copy `app/.env.example` to `app/.env` to point at a different API URL.

Live-mode records survive a restart with `PERSIST=1 DATA_MODE=live npm run dev` in `/server`.

## The five-minute demo flow

1. **Landing page** (`/`) — the loop: Client Call → CallJoyna Signal → Continuity Capsule → Execution Debt → ISL Sprint → Verification → Outcome.
2. **Command Center** — Sarah flagged for execution debt (strong activity, weak direct close), promises at risk, continuity risks, one failed event.
3. **Elizabeth's Continuity Capsule** — previous conversation, Home + Auto bundle interest, text preference, the 4 PM promise, documents, next best action, and the handoff warning: *do not restart discovery*.
4. **Promise Ledger** — the final bundle quote promised by 4:00 PM, with the exact transcript quote and confidence score.
5. **Evidence Board** — 5 of 7 comparable quote calls end in vague follow-up ("I'll send that over and you can take a look"). Approve / edit / reject each finding.
6. **Sprint Builder** — approve the Direct Close Sprint (ISL masterclasses + SOP + role-play prompt, manager approval required).
7. **Verification Window** — the next 5 comparable quote calls, each verified / not improved / excluded, with manager corrections.
8. **Outcome Review** — seeded before/after: direct close 29% → 80%, close rate 17% → 27%. Labeled: *associated movement, not automatic causation*.
9. **Playbook Compiler** — "Direct Close After Cost Presentation v2.1", versioned and deployed to 12 agencies.
10. **Ops Console** — a CallJoyna-style event delivered twice after a timeout: retry, idempotency-key match, safe manual replay, **zero duplicate sprints**.

Use the role switcher (bottom of sidebar) to view as Vlad (owner), Natalie (team lead), Sarah (producer) — role-based navigation.

## Architecture

```
app/       React 19 + TypeScript + Tailwind v4 + GSAP + Framer Motion + Recharts
  src/lib/types.ts      Domain model (mirrors server schema)
  src/lib/seed.ts       Seeded demo data — Cherchenko Demo Agency
  src/state/store.tsx   Demo mutations + append-only audit trail
server/    Runnable Node.js + GraphQL backend (zero-build ESM)
  src/store.mjs         Tenant store + RBAC + idempotent job engine + audit
  src/schema.mjs        Executable GraphQL schema (typeDefs + resolvers)
  src/server.mjs        Yoga GraphQL + real CallJoyna webhook + health
  demo.mjs              End-to-end suite — 14 use cases, all passing
  schema.sql            PostgreSQL — tenant-ready (agency_id + RLS), idempotency
                        unique indexes, append-only audit, job timelines
  schema.graphql        GraphQL SDL — queries, mutations, command-center aggregate
research/  Public-source research: source map, confirmed facts, unknowns,
           product decisions, design inspiration, prototype requirements
```

## Technical behaviors demonstrated

- **Tenant-ready data model** — every entity carries `agency_id`; RLS policy sketch included.
- **Role-based views** — owner/team-lead vs producer navigation.
- **GraphQL-style API layer** — full SDL with typed inputs and command-center aggregate.
- **Mock CallJoyna event ingestion** — `calljoyna.call.analyzed` events → processing jobs.
- **AI-style evidence extraction** — every finding has a transcript span, confidence, and playbook version.
- **Human approval & correction** — approve/edit/reject findings, manager corrections in verification.
- **Versioned playbooks** — semantic versions, changelogs, per-tenant pinning.
- **Idempotent event processing** — duplicate deliveries parked by key; replay reuses the existing sprint.
- **Retry & replay** — exponential backoff timeline + safe manual replay in the Ops Console.
- **Audit trail** — every AI and human decision, append-only, in the global audit drawer.
- **Compliance posture** — no binding insurance advice; AI only suggests review opportunities for licensed agents.

## Imagery

Photography in `app/public/img/` is downloaded from Unsplash (Unsplash License — free for commercial
use, no attribution required) and portrait placeholders from randomuser.me. All people shown are
stock/placeholder imagery, not real clients or staff — swap in real agency photography before any
production use.

## Positioning honesty

This is a public product hypothesis. CallJoyna, Daily Stat Tracker, SOP Vault and ISL may already
solve parts of this internally — the prototype respects that and positions itself as the connective
layer above them, built from public research only (see `research/`).
