# Design Inspiration — Premium Dark B2B "Command Center"

Aesthetic target: the confidence of Linear/Vercel/Datadog-dark crossed with a mission-control room — because the product's promise is *operational certainty* ("nothing gets dropped"). The agency owner should feel like a flight director, not a spreadsheet janitor.

## 1. Overall visual system
- **Dark base, warm accent.** Near-black blue-charcoal background (#0A0E14–#0D1117 range), one high-energy accent (electric amber or signal green reads "live ops" better than SaaS purple), one danger hue reserved exclusively for Execution Debt / Broken promises so red always *means* something.
- **Typography:** grotesk display for numbers-forward heroes (premium volume, policies/month), tabular mono for stats and ledger rows — the Daily Stats Sheet heritage suggests a "stat sheet made cinematic" feel. Big numerals are the brand: 152 policies, $40k/mo, 15–20 opportunities/day.
- **Texture:** subtle grid/graph-paper background in hero and radar sections (nod to the stat sheet); faint scanline or radar-sweep motif on the Execution Debt Radar only.
- **Glass cards:** low-opacity fills (4–8% white), 1px inner border (white 8–12%), backdrop-blur 12–20px, soft 24px radius. Elevation via border glow, not drop shadows. Reserve strongest glow for "verified" moments.

## 2. Cinematic landing (GSAP ScrollTrigger story)
Narrative scroll = the loop itself, in four pinned chapters using the core copy line as the spine:
1. **"CallJoyna captures the conversation."** — pinned section, a call waveform draws in, a grade chip and a Golden Nugget card pop out of it.
2. **"ISL teaches the behavior."** — the six script steps (The Hook → Referral Wrap-Up) light up as a horizontal step rail; scrub-linked progress.
3. **"Daily Stats show the result."** — counters animate ($15k → $45k), a sparkline rises with scroll.
4. **"ISL Performance Compiler closes the loop."** — the three prior artifacts (nugget card, step rail, sparkline) physically converge into one glass "compiled playbook" card; loop ring completes with a satisfying 360° stroke-draw.
- Techniques: `ScrollTrigger.pin` + `scrub`, SVG stroke-dashoffset for the loop ring, `gsap.utils.snap` for counter ticks, reduced-motion fallback (static stacked sections) required.
- Hero: one sentence, one number, one CTA. E.g., "Close the loop on every call, every rep, every day." Sub: authentic vocabulary ("Morning Huddle to Mid-Day Recap to verified behavior — compiled.").

## 3. Command-center patterns (app shell)
- **Left rail:** icon nav with module names; "Today" pinned on top (Huddle / Recap / EOD rhythm). Collapsible to icons.
- **Status chips everywhere** — the core UI atom. One chip system reused across modules: `Kept` (green), `At Risk` (amber), `Broken` (red), `Verified` (accent + check), `Simulated feed` (dashed border neutral), `Awaiting approval` (pulsing outline). Chips are pill-shaped, 11–12px caps text, dot-prefixed.
- **Audit drawers:** every automated suggestion (sprint draft, huddle agenda, nominated verification calls) opens a right-side drawer showing *why*: source signals (call IDs, stat deltas), rule applied, timestamp, and an explicit "Approve / Edit / Dismiss" footer. This is the visual encoding of "not an autonomous advisor."
- **Radar visualization** (Execution Debt Radar): hexagonal/6-axis radar matching the six script steps; debt renders as a decaying red overlay area; sweep animation on load only.
- **Ledger aesthetics** (Promise Ledger): banking-ledger rows — mono type, right-aligned dates, running "outstanding promises" total in the header. A ledger implies accountability; lean into it.
- **Evidence Board:** dark corkboard/case-file metaphor restrained to a masonry of glass cards, each stamped with source chip (CallJoyna / Daily Stats / ISL LMS) and a timestamp; connecting lines drawn on hover between evidence and the conclusion card.

## 4. Motion rules
- Motion communicates state change, never decoration inside the app: chip transitions (At Risk → Kept) get a 300ms color sweep + haptic-feeling scale 1.0→1.04→1.0.
- Numbers always count up/down through intermediate values (owners trust moving numbers).
- Drawer slide 240ms cubic-bezier(0.32, 0.72, 0, 1); page transitions instant — command centers don't fade.
- One "ceremony" animation allowed: Playbook compile (progress ring → stamped "COMPILED v1.2" seal). Everything else stays quiet.

## 5. Voice & copy style (from research)
- Vlad's public voice: direct, imperative, numbers-first, zero hedging ("close sales in the FIRST CALL," "assertive, not aggressive"). UI copy should match: "Verify the behavior." "Draft Monday's huddle." "3 promises at risk."
- Section headers can quote ISL verbatim where earned: "Training is Not Something You've Done, It's Something You Do."
- Label simulated data honestly and visibly — trust is the product.

## 6. Anti-patterns to avoid
- Generic purple-gradient SaaS look; stock 3D blobs; fake enterprise density (endless filters). 
- Anything resembling a call player or LMS lesson page — visually reinforces the "we don't rebuild upstream tools" rule.
- Confetti/gamification: this buyer runs a P&L, not a leaderboard toy. Recognition = the Verified chip and the compiled seal, nothing louder.
