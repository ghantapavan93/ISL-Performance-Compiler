# Unknowns & Questions for Vlad

Everything below is **(c) Unknown** as of 2026-07-05 — not stated in any retrieved public source. The prototype must treat these as explicit assumptions, and the demo should be resilient to any answer.

## Ecosystem ownership & relationships
1. Is CallJoyna owned/built by Vlad or the ISL team? (Public CallJoyna site never mentions ISL or Vlad — strong ecosystem-fit inference only.)
2. Do "Daily Stat Tracker" and "SOP Video Vault" exist today as shipped software, internal tools, or roadmap items? (Public evidence: only a free "Agency Daily Stats Sheet" template and a careers-page "Productivity Tool" mention.)
3. Is there a shared account/identity system across ISL, CallJoyna, and the other tools, or are they fully separate logins?

## Data & integration surface
4. Does CallJoyna expose an API or webhooks (call grades, Golden Nuggets, action items)? What are the data shapes?
5. Where do Daily Stats live — spreadsheet, web app, database? Can they be pulled programmatically or is entry manual?
6. Which CRM does Vlad's agency (and typical ISL member agencies) run? Which VoIP (of CallJoyna's supported list) is most common?
7. Does ISL's LMS track lesson completion / role-play attendance per producer in a queryable way?
8. How is SOP Video Vault organized — by role, by workflow, by ritual? Is watch data tracked?

## Operating model of the agency
9. Current team size and role split (producers vs. SDRs vs. CX managers) at Cherchenko Insurance Agency?
10. Exact structure of the Morning Huddle and Mid-Day Recap — agenda, duration, who runs it, what stats are read out?
11. What does the owner review weekly vs. daily? What currently falls through the cracks between a graded call and next week's coaching?
12. How are producer commitments ("I'll practice the Multi-Lining step") currently recorded and followed up — memory, Slack, spreadsheet, nothing?
13. What triggers a Perfect Practice Coaching Call submission — self-selection, manager pick, CallJoyna score?

## Metrics & benchmarks
14. Which numbers does Vlad consider the canonical producer scorecard (quotes/day, close rate, items per household, premium/month, talk time)?
15. Are the public benchmarks ($40k/mo producer, 15–20 SDR opportunities/day) the real internal targets, or marketing rounding?
16. Retention/renewal/cancellation metrics: what does the service side track daily?
17. What does "execution debt" look like to him — missed role-plays, unworked leads, unkept client promises, un-coached low-graded calls?

## Business intent for the Compiler
18. Who is the buyer persona: his own agency first (dogfood), ISL members, or Farmers district managers (the "Enterprise/district" tier)?
19. Multi-agency rollout: does he want district-level aggregation (his profile shows 6 licensed states)?
20. Pricing appetite relative to ISL ($200–300/mo) — is the Compiler an ISL Pro upsell, a separate SKU, or a bundle?
21. Compliance constraints: call recordings contain PII — what are the retention/consent rules per state he cares about (TX + CO, IL, MI, MO, OH)?
22. How autonomous may the system be? (Product rule says NOT an autonomous advisor — confirm where the human-approval line sits: does a sprint auto-assign, or does the owner approve everything?)
23. The Senior Full-Stack Developer listing (React/JS, CallJoyna, Daily Stat Tracker, SOP Video Vault) was not publicly findable — what stack is the ecosystem actually on, and what does he expect the Compiler to integrate with first?

## What we must NOT claim without his confirmation
- That CallJoyna is his product.
- Any real premium, retention, or close-rate figures for his agency beyond the self-reported marketing numbers.
- That any integration (CallJoyna API, Daily Stat Tracker feed, SOP Vault deep links) exists today — prototype labels these as "simulated feed."
- Any product line outside the Farmers profile list (no loans, no health insurance, no banking).

## Top 10 questions to open the demo conversation
1. "Walk me through yesterday at your agency — huddle to close of day. Where did something get dropped?"
2. "When CallJoyna grades a call poorly, what happens next, step by step, today?"
3. "How do you know a producer actually changed the behavior after a Perfect Practice Coaching Call?"
4. "What promise made to a client this week is most at risk of being forgotten?"
5. "Which stats do you personally read every morning, and which do you wish existed?"
6. "If a producer is at $25k/month against the $40k benchmark, how do you currently diagnose why?"
7. "What would you want compiled automatically into next Monday's huddle agenda?"
8. "Can we get read access to CallJoyna summaries/action items — or do we start with manual/CSV?"
9. "For a rollout to ISL member agencies, what's the minimum an owner must see in week one to keep paying?"
10. "Where is the line where automation would feel like it's selling or advising without you?"
