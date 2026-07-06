# Deep Research Synthesis — Vlad Cherchenko / Insurance Sales Lab

Run: deep-research workflow (wf_e68b742a-9b0), 2026-07-06. 5 angles, 15 sources, 63 claims,
25 adversarially verified (3-vote). 13 CONFIRMED (3-0), 1 REFUTED, 11 unverified (verify agents hit
the nightly session limit before voting). Synthesis below written by hand from the verified set.

## (a) CONFIRMED — public source, 3-0 adversarial vote

1. **The founding diagnostic (the origin of the whole system).** Producers spent only **1 hour/day on
   the phone despite 8-hour office days**; the driving question became *"How do I get my producers to
   spend 7 hours a day on the phone, quoting one new prospect every hour?"*
   — insurancesaleslab.com/agency-story. **This is the thesis: the gap between the 8-hour day and the
   1 productive hour IS execution debt. Feature it.**
2. **5 Core Systems**: hiring · first-month producer performance (write $40k in month one) · team
   motivation · metric measurement · service efficiency with retention. — /agency-story
3. **Three masterclasses, named instructors**: Personal Lines — **Vlad Cherchenko**; Commercial —
   **Keith Wagner**; Life — **David Porter** (author of *"Juror #1"*). — insurancesaleslab.com
4. **6-Step Script To A One Call Close** works across old leads, new leads, referrals, and
   cross-selling to existing clients. — /vlads-story
5. **Coaching philosophy**: *"The main technique is keeping things simple. Simple is persuasive."* — /vlads-story
6. **Named rituals/frameworks**: One-Call Close Masterclass · 15-Minute Interactive Morning Role-Play ·
   Wednesday Coaching Call · Multi-Lining (Auto, Homeowners, Renters, Umbrella). — insurancesaleslab.com
7. **Producer benchmarks (testimonials)**: $15,000 → $45,000/mo; *"$124,000 in premium for the month"*;
   Vlad runs an agency writing **>$1,000,000 P&C premium monthly**. — insurancesaleslab.com
8. **ISL = "The Agency Growth Platform"** — write more business, hire better, manage teams. — LinkedIn company page
9. **One-Call Close Masterclass** = close on initial contact **even at premium pricing**. — LinkedIn
10. **Agency of record**: 6565 N Macarthur Blvd, Suite 260, Irving, TX 75039 · license 2735850 ·
    (214) 466-6250. — Farmers agent profile
11. **Product lines**: Auto, Home, Life, Renters, Business, Condo, Motorcycle & Recreational (boats,
    ATVs, RVs, PWC), Umbrella, Auto+Home & Auto+Renters bundling, Financial Solutions/Asset Mgmt. — Farmers
12. Vlad is associated with ISL and separately runs the Farmers agency. — LinkedIn

## (b) STRONG INFERENCE (extracted, high-confidence, not fully vote-verified)

- **CallJoyna** = "Record, Transcribe, and Score Every Call": automatic summaries ("understand what
  happened without listening"), a numeric grade, objections raised + how handled, "Golden Nuggets"
  coaching points, "Ask Joyna," per-call action items. **Invite-only, no public API** → integration
  must be webhook/export/adapter. — calljoyna.com
- **Three roles + benchmarks**: Sales Agents ≈ **$40k/mo P&C**; **SDRs = 15–20 new opportunities/day**;
  **Customer Experience Managers** own onboarding, daily organization, cross-sell identification. — bootcamp
- **Daily rituals at Cherchenko agency**: Morning Huddle · Daily Role-Play · Mid-Day Recap. — bootcamp
- **6-Step named steps**: (1) The Hook (opening ~20 seconds) · (2) Building Value vs Selling on Price ·
  (3) Multi-Lining Policies · (4) Cost Presentation · (5) Asking For The Sale · (6) Sale Wrap-Up &
  Onboarding Appointment.
- **Founding numbers**: exam July 11 2014, no lead budget, 15,000+ cold calls, 100 policies by month 6,
  152 policies/month by month 9 solo. — /vlads-story
- Wednesday Coaching Call at 1pm CST reviews **real call recordings** (CallJoyna's domain).
- 30-day hands-on implementation; teams start the day with a **10-minute warm-up**.

## (c) REFUTED — do NOT use

- ✗ "$1.1M for three consecutive months, $1.3M record month, $65k/mo avg per producer" (1-2 vote).
  **Use only the confirmed figures: $60k avg, $40k floor, $1M+/mo agency.** Never cite $65k or $1.3M.

## (d) PROTOTYPE / ARCHITECTURE IMPLICATIONS

1. **Lead the product with the 1→7 hours origin insight.** It is Vlad's own founding story AND the
   literal definition of execution debt. Highest-resonance narrative we have.
2. **Align the One Call Close radar axes to the exact 6 steps** (…Sale Wrap-Up & Onboarding, not
   "Referral Wrap-Up").
3. **Make playbooks real**: attribute masterclasses to Keith Wagner (Commercial) and David Porter (Life).
4. **The four-tool integration map** (honest): CallJoyna (calls, no API → webhook/export) → Compiler →
   Daily Stat Tracker (outcomes) + SOP Vault (training links) + ISL platform (playbooks/onboarding).
5. **Model the three roles** (Sales Agent / SDR / CX Manager) with their real daily benchmarks.
6. **Use CallJoyna's real vocabulary** on the data-flow page (Golden Nuggets, Ask Joyna, grade + objections).

## Remaining unknowns to ask Vlad
- How does Daily Stat Tracker actually capture stats (manual entry? phone-system feed?) and what fields?
- Does CallJoyna expose any export/webhook, or is it screen-only today?
- What exactly lives in the SOP Video Vault and how is it indexed/assigned?
- After CallJoyna flags a pattern, what happens next today — and is it verified on future calls at all?
