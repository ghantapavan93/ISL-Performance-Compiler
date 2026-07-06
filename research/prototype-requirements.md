# Prototype Requirements — ISL Performance Compiler (12 Modules)

## Global rules (apply to every module)
- **Positioning line, everywhere:** "CallJoyna captures the conversation. ISL teaches the behavior. Daily Stats show the result. **ISL Performance Compiler closes the loop.**"
- **This is a public product hypothesis** — the connective execution layer. It is NOT: a CallJoyna clone, a CRM, a call summarizer, a training library, a policy extractor, or an autonomous advisor. Each module states what it consumes from upstream and what it hands downstream.
- **Human-in-the-loop:** every automated artifact (sprint, agenda, nomination, rollout) carries `Awaiting approval` until the owner acts. Audit drawer on every automated suggestion (signals used, rule, timestamp, Approve/Edit/Dismiss).
- **Roles (confirmed):** Agency Owner, Producer/Sales Agent, SDR, Customer Experience Manager (CX/service).
- **Behavior taxonomy (confirmed):** the 6-Step Script — The Hook, Value Building, Multi-Lining, Cost Presentation, Asking for Sale, Referral Wrap-Up — plus service behaviors (rate-increase calls, cancellations/saves, cross-sell ID, Google review requests).
- **Product lines (confirmed, exhaustive):** Auto, Home, Renters, Condo, Life, Umbrella, Business, Motorcycle, Boat/ATV/RV. Never health insurance, never loans.
- **Benchmarks (confirmed, public):** Producer $40k/mo P&C premium; SDR 15–20 new opportunities/day; producer arc demo data $15k → $45k/mo.
- **Data sources:** all feeds labeled `Simulated feed` chips — CallJoyna (grades, Golden Nuggets, action items), Daily Stat Tracker (daily stats), ISL LMS (masterclass/role-play completion), SOP Video Vault (SOP watch status). Integration reality is unverified (see unknowns-and-questions.md).
- **Design:** dark command-center, glass cards, status chip system (Kept / At Risk / Broken / Verified / Simulated feed / Awaiting approval) — see design-inspiration.md.

---

## 1. Landing
- Cinematic dark hero + GSAP ScrollTrigger 4-chapter story = the loop (capture → teach → result → compile). Reduced-motion fallback.
- Hero: one sentence + one number + CTA ("See the Command Center"). Authentic vocabulary: One Call Close, Morning Huddle, Mid-Day Recap, Perfect Practice Coaching Call, Multi-Lining, A-Players.
- Narrative section built from Vlad's story shape: 15,000 cold calls → 152 policies/month → a compiled system. Label premium claims as self-reported ("as told in Vlad's Story").
- Explicit "What it is NOT" strip (the anti-scope list) — differentiation is a feature.
- Social proof strip: Farmers awards (Topper Club, Prime, Presidents Council), testimonial shapes ("doubled sales with the same size team").
- Pricing teaser positioned relative to ISL norms ($200–300/mo anchor) marked "hypothesis."

## 2. Agency Command Center
- Owner's home. Organized around the confirmed daily rhythm: **Morning Huddle → Daily Role-Play → Mid-Day Recap → EOD stats.**
- "Today" spine: auto-drafted huddle agenda (from yesterday's execution debt + at-risk promises), role-play attendance, mid-day stat deltas vs. pace, EOD close-out.
- Top-line tiles: Execution Debt total, Promises at Risk, Sprints in Verification, Premium pace vs. $40k/producer benchmark.
- Every tile deep-links to its owning module; every automated item has audit drawer + approval state.

## 3. Client Continuity Capsule
- Per-household capsule (NOT a CRM): promises made on calls (from CallJoyna action items), coverage lines held vs. ISL multi-line ideal (Auto/Home/Umbrella/Life), next kept-promise action, CX-manager owner.
- Cross-sell *identification* only (confirmed CX-manager duty) — surfacing a gap is allowed; drafting/sending client messages is not (not an autonomous advisor).
- Continuity timeline: call → promise → kept/broken → renewal/retention effect.
- No quoting, no policy documents, no lead pipeline.

## 4. Promise Ledger
- Ledger of every commitment: **to clients** (from call action items) and **to the team/coach** ("will drill Multi-Lining this week").
- Ledger-row aesthetic, mono type, running outstanding total. Status chips: Kept / At Risk / Broken / Verified.
- Aging logic: promises accrue risk with days outstanding; feeds Execution Debt.
- Source attribution per row (call ID, huddle date). Embodies CallJoyna's line extended across weeks: "nothing gets dropped, forgotten, or handled by memory alone" — *between* calls, not just within one.

## 5. Producer Diagnostic / Execution Debt Radar
- Per-producer 6-axis radar keyed to the six script steps + service behaviors; each axis scored from CallJoyna step-level grades (simulated).
- **Execution Debt** (signature hypothesis metric, labeled as such): unresolved coaching items × days outstanding + missed role-plays + broken team promises.
- Role-aware views: Producer (script steps), SDR (opportunities/day vs. 15–20), CX (saves, cross-sell IDs, review requests).
- Diagnosis output = a *recommended sprint*, never a verdict; hands off to Sprint Builder with approval gate.

## 6. Evidence Board
- Case-file board assembling *why we believe* a behavior gap exists: call-moment cards (link out to CallJoyna — no embedded player), stat snapshots, role-play attendance, Golden Nuggets.
- Every card stamped with source chip + timestamp; hover draws connection lines to the conclusion card.
- Purpose: make the Compiler auditable — the owner can defend any coaching conversation with evidence.

## 7. ISL Sprint Builder
- Converts a diagnosis into a 1–2 week **behavior sprint** assigning *existing* ISL assets: masterclass lessons, Interactive Morning Role-Play drills, SOP Video Vault videos. **Never authors training content.**
- Preset playbooks: "New Producer Week 1–2" (five-day onboarding, "selling by their second week"), "Multi-Lining Recovery," "Referral Wrap-Up Habit."
- Each sprint declares: target behavior (one of the six steps), evidence baseline, verification criteria, verification window dates.
- Owner approves before assignment (Awaiting approval chip).

## 8. Verification Window
- Post-sprint period where the system nominates 2–3 real graded calls in which the target behavior should appear.
- Human verification: owner/coach marks Verified / Not yet — ideally during the **Wednesday Perfect Practice Coaching Call** (confirmed ritual). The module frames itself as prep + capture for that call.
- No auto-verification; the machine nominates, the human rules. Failed verification loops back to Diagnostic with the new evidence.

## 9. Outcome Review
- Answers exactly one question per sprint: **did the stat move?** Before/after from Daily Stat Tracker feed (simulated): premium/month, policies, items per household, close rate, opportunities/day, retention/cancellation.
- Demo arc mirrors the confirmed testimonial shape: producer $15k → $45k/mo.
- Ties behavior (verified) → outcome (stat delta) → decision (compile / iterate / drop). Not a BI dashboard — fixed views only.

## 10. Playbook Compiler
- When a sprint is Verified AND the stat moved, one-click **Compile**: freezes the diagnosis → sprint → verification → outcome chain into a versioned, reusable playbook ("COMPILED v1.0" seal ceremony).
- Playbook contents: target behavior, ISL asset list, benchmark deltas, verification criteria — portable to other producers/agencies.
- Narrative mirror of Vlad's own arc: an individual's winning behavior becomes the system (his script → ISL; a producer's fix → a playbook).

## 11. Agency Rollout Control
- Push compiled playbooks to multiple agencies/locations (justified by ISL's Enterprise/district tier + Vlad's 6 licensed states: CO, IL, MI, MO, OH, TX).
- Per-agency adoption board: Assigned → In Sprint → Verifying → Compiled locally; adoption %, stat lift per agency.
- Lightweight rollout board, not device management; district-manager persona view.

## 12. Ops & Reliability Console
- Trust surface: feed health per source (CallJoyna, Daily Stat Tracker, ISL LMS, SOP Video Vault) with last-sync, Simulated vs. Live labels, error states.
- Global audit log: every automated suggestion, who approved/dismissed, when.
- Compliance notes panel: call data contains PII; retention/consent flagged per licensed state (TX, CO, IL, MI, MO, OH) — marked "requires confirmation" (unknowns doc #21).
- Kill switches: pause all automation per module — the visible embodiment of "not an autonomous advisor."

---

## Demo data requirements
- 1 agency (Irving, TX flavor), 6–8 staff: 3 producers, 2 SDRs, 1 CX manager, owner (+optional office manager) — consistent with 1–10 employee listing.
- 3 weeks of simulated CallJoyna grades across the six steps; one producer on the $15k→$45k arc; one SDR under the 15–20 opportunities/day benchmark; ~20 household capsules using only the Farmers product lines.
- One full loop pre-baked for the golden-path demo: low Multi-Lining grade → Evidence Board → Sprint (role-play drills + SOP video) → Verification on 3 calls → stat lift → Compiled playbook → rolled out to a second (fictional) location.
