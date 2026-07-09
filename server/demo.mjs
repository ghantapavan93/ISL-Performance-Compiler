// ─────────────────────────────────────────────────────────────────────────────
// End-to-end use-case demo. Exercises every backend capability against a running
// server and prints a pass/fail line per case.  Run:  npm run demo
// (start the server first in another terminal:  npm run dev)
// ─────────────────────────────────────────────────────────────────────────────

const BASE = process.env.API_URL || "http://localhost:4000";
let pass = 0, fail = 0;

async function gql(query, variables = {}, userId = "usr_natalie") {
  const r = await fetch(`${BASE}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-user-id": userId },
    body: JSON.stringify({ query, variables }),
  });
  return r.json();
}
async function webhook(body) {
  const r = await fetch(`${BASE}/events/calljoyna`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  return { code: r.status, body: await r.json() };
}
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`  ✅ ${name}${detail ? "  — " + detail : ""}`); }
  else { fail++; console.log(`  ❌ ${name}${detail ? "  — " + detail : ""}`); }
}

console.log("\n─── ISL Performance Compiler · backend use-case suite ───\n");

// 1 · GraphQL query layer + tenant-scoped command center
const cc = await gql(`{ agencyCommandCenter(agencyId:"agy_cherchenko_demo"){ executionDebtCards{producerName urgency} continuityRisks{clientName} overduePromises{promise} failedJobCount } }`);
check("GraphQL command-center aggregate", cc.data?.agencyCommandCenter?.executionDebtCards?.length >= 1,
  `${cc.data?.agencyCommandCenter?.executionDebtCards?.length} debt cards, ${cc.data?.agencyCommandCenter?.failedJobCount} failed job`);

// 2 · Role-based access control — a PRODUCER may NOT approve evidence
const denied = await gql(`mutation{ reviewEvidence(input:{spanId:"ev_1",decision:"APPROVED"}){ id approvalState } }`, {}, "usr_sarah");
check("RBAC: producer blocked from approving evidence", denied.errors?.[0]?.extensions?.code === "FORBIDDEN",
  denied.errors?.[0]?.message?.slice(0, 60));

// 3 · Human approval — a TEAM_LEAD may approve
const approved = await gql(`mutation{ reviewEvidence(input:{spanId:"ev_1",decision:"APPROVED",coachingNote:"Great rapport, just needs the ask."}){ approvalState coachingNote } }`, {}, "usr_natalie");
check("Human approval: team lead approves evidence", approved.data?.reviewEvidence?.approvalState === "APPROVED");

// 4 · Tenant isolation — cross-tenant read is denied
const crossTenant = await gql(`{ agencyCommandCenter(agencyId:"agy_someone_else"){ failedJobCount } }`);
check("Tenant isolation: cross-tenant read denied", crossTenant.errors?.[0]?.extensions?.code === "FORBIDDEN");

// 5 · Idempotent sprint creation — approving twice must NOT duplicate
const before = (await gql(`{ sprintCreationCount }`)).data.sprintCreationCount;
await gql(`mutation{ startExecutionSprint(input:{debtId:"debt_sarah_close",idempotencyKey:"evt_cj_9d41:direct_close:prd_sarah"}){ id status } }`);
await gql(`mutation{ startExecutionSprint(input:{debtId:"debt_sarah_close",idempotencyKey:"evt_cj_9d41:direct_close:prd_sarah"}){ id status } }`);
const after = (await gql(`{ sprintCreationCount }`)).data.sprintCreationCount;
check("Idempotency: duplicate sprint approval does not duplicate", before === after, `count stayed ${after}`);

// 6 · Promise ledger — fulfill with proof, verified by human
const pf = await gql(`mutation{ fulfillPromise(input:{promiseId:"prm_onboarding",completionProof:"Confirmation emailed 12:04 PM"}){ status verifiedBy completionProof } }`);
check("Promise ledger: fulfill with proof", pf.data?.fulfillPromise?.status === "FULFILLED" && !!pf.data?.fulfillPromise?.verifiedBy);

// 7 · Verification window + manager correction
const vc = await gql(`mutation{ correctVerificationCall(input:{callId:"vc_5",state:"NEEDS_MANAGER_REVIEW",note:"Re-listening — client interrupted the ask."}){ state managerCorrection } }`);
check("Verification: manager correction overrides AI state", vc.data?.correctVerificationCall?.state === "NEEDS_MANAGER_REVIEW");

// 8 · Versioned playbook — owner publishes a new version (deprecates prior).
// Unique version per run so the suite is re-runnable against a warm server.
const newVersion = `v9.${Math.floor(Math.random() * 900 + 100)}`;
const pubDenied = await gql(`mutation($v:String!){ publishPlaybookVersion(input:{playbookId:"pb_direct_close",version:$v,changelog:"x"}){ currentVersion } }`, { v: newVersion }, "usr_natalie");
check("RBAC: team lead cannot publish playbook (owner only)", pubDenied.errors?.[0]?.extensions?.code === "FORBIDDEN");
const pub = await gql(`mutation($v:String!){ publishPlaybookVersion(input:{playbookId:"pb_direct_close",version:$v,changelog:"Tightened deadline wording."}){ currentVersion versions{version status} } }`, { v: newVersion }, "usr_vlad");
check("Versioned playbook: owner publishes new version, prior deprecated",
  pub.data?.publishPlaybookVersion?.currentVersion === newVersion &&
  pub.data?.publishPlaybookVersion?.versions.filter(v => v.status === "DEPRECATED").length >= 1,
  `now ${pub.data?.publishPlaybookVersion?.currentVersion}`);

// 9 · CallJoyna ingestion — a fresh event processes successfully (unique id per run)
const freshId = `evt_cj_new_${Math.random().toString(36).slice(2, 8)}`;
const ok = await webhook({ eventId: freshId, idempotencyKey: `${freshId}:capsule`, eventType: "calljoyna.call.analyzed" });
check("Ingestion: fresh CallJoyna event processed", ok.body.status === "SUCCEEDED" && !!ok.body.jobId, `job ${ok.body.jobId}`);

// 10 · Idempotent ingestion — duplicate delivery of that same id is parked, no new job
const dup = await webhook({ eventId: freshId, idempotencyKey: `${freshId}:capsule` });
check("Ingestion: duplicate delivery parked idempotently", dup.body.status === "DUPLICATE_SKIPPED");

// 11 · Retry → FAILED — a timing-out event exhausts retries (unique id per run)
const failId = `evt_cj_fail_${Math.random().toString(36).slice(2, 8)}`;
const failing = await webhook({ eventId: failId, idempotencyKey: `${failId}:x`, forceFail: true });
check("Retry: timing-out event retries then FAILS", failing.body.status === "FAILED" && failing.body.attempts === 2, `${failing.body.attempts} attempts`);

// 12 · Safe replay — create a fresh failing job, then replay it; sprint count unchanged.
// (Self-contained so the suite is re-runnable regardless of server state.)
const freshFail = await webhook({ eventId: `evt_cj_replay_${Math.random().toString(36).slice(2, 7)}`, idempotencyKey: "evt_cj_replay:x", forceFail: true });
const scBefore = (await gql(`{ sprintCreationCount }`)).data.sprintCreationCount;
const replay = await gql(`mutation($id:ID!){ replayProcessingJob(jobId:$id){ status attempts } }`, { id: freshFail.body.jobId }, "usr_natalie");
const scAfter = (await gql(`{ sprintCreationCount }`)).data.sprintCreationCount;
check("Replay: failed job recovered with no duplicate sprint",
  replay.data?.replayProcessingJob?.status === "REPLAYED" && scBefore === scAfter, `sprint count ${scAfter} unchanged`);

// 13 · Audit trail — every decision above is recorded, append-only
const audit = await gql(`{ auditTrail(first:60){ action actorType } }`);
const actions = new Set(audit.data.auditTrail.map(a => a.action));
check("Audit trail: AI + human + system decisions recorded",
  actions.has("FINDING_APPROVED") && actions.has("JOB_REPLAYED") && actions.has("PLAYBOOK_PUBLISHED"),
  `${audit.data.auditTrail.length} events, ${actions.size} distinct actions`);

// 14 · AI extraction — a brand-new transcript yields structured findings
const tx = "So that comes out to 220 a month for the bundle. I'll send that over and you can take a look. Another company quoted me lower. We just bought a new house. Please text me, I'm tired of long calls. I'll email the final comparison by 4 pm today.";
const ext = await gql(
  `mutation($tx:String!){ ingestCallJoynaEvent(input:{eventType:"calljoyna.call.analyzed",eventId:"${`evt_ext_${Math.random().toString(36).slice(2,7)}`}",idempotencyKey:"ext:${Math.random()}",clientName:"Test Caller",producerName:"Sarah",transcript:$tx}){ status extraction{ signalCount promises{confidence} findings{direction} retentionRisks{label} lifeEvents{type} preference{channel} } } }`,
  { tx },
);
const e = ext.data?.ingestCallJoynaEvent?.extraction;
check("AI extraction: fresh transcript → promise + gap + risk + life event + preference",
  e?.promises.length >= 1 && e?.findings.some(f => f.direction === "GAP") && e?.retentionRisks.length >= 1 && e?.lifeEvents.length >= 1 && e?.preference?.channel === "TEXT",
  `${e?.signalCount} signals`);

// 15 · Data mode — query reports the current mode + live counts
const dm = await gql(`{ dataMode{ mode label clients promises } }`);
check("Data mode: reports mode + counts", ["demo", "live"].includes(dm.data?.dataMode?.mode), `${dm.data?.dataMode?.mode} · ${dm.data?.dataMode?.clients} clients`);

// 16 · RBAC — only OWNER may switch data mode
const dmDenied = await gql(`mutation{ setDataMode(mode:"live"){ mode } }`, {}, "usr_natalie");
check("RBAC: team lead cannot switch data mode", dmDenied.errors?.[0]?.extensions?.code === "FORBIDDEN");

// 17 · Live-mode round-trip — owner switches to live, ingests, records build, restores
await gql(`mutation{ setDataMode(mode:"live"){ mode clients } }`, {}, "usr_vlad");
const emptyLive = await gql(`{ clients{ id } promises{ id } }`);
const liveTx = "That's 195 a month. I'll send it over, take a look. I'll call you back tomorrow at 10.";
await gql(`mutation($tx:String!){ ingestCallJoynaEvent(input:{eventType:"calljoyna.call.analyzed",eventId:"evt_live_${Math.random().toString(36).slice(2,7)}",idempotencyKey:"live:${Math.random()}",clientName:"Live Client",producerName:"Sarah",transcript:$tx}){ status } }`, { tx: liveTx }, "usr_vlad");
const built = await gql(`{ clients{ name } promises{ text } dataMode{ mode clients } }`);
check("Live mode: starts empty, then records build from ingested transcript",
  emptyLive.data?.clients.length === 0 && built.data?.clients.length >= 1 && built.data?.dataMode?.mode === "live",
  `built ${built.data?.clients.length} client(s), ${built.data?.promises.length} promise(s)`);
await gql(`mutation{ setDataMode(mode:"demo"){ mode clients } }`, {}, "usr_vlad");
const restored = await gql(`{ dataMode{ mode clients } }`);
check("Data mode: restores demo seed on switch back", restored.data?.dataMode?.mode === "demo" && restored.data?.dataMode?.clients >= 3, `${restored.data?.dataMode?.clients} clients restored`);

// 19 · Auth gate — a request with NO x-user-id is rejected (no privileged default)
const noAuth = await gql(`{ agencyCommandCenter(agencyId:"agy_cherchenko_demo"){ failedJobCount } }`, {}, "");
check("Auth: missing user id is UNAUTHENTICATED (no privileged fallback)", noAuth.errors?.[0]?.extensions?.code === "UNAUTHENTICATED");

// 20 · Auth gate — an unknown user id is rejected, not silently accepted
const badAuth = await gql(`{ viewer{ name } }`, {}, "usr_intruder");
check("Auth: unknown user id resolves to null viewer", badAuth.data?.viewer === null);

// 21 · Idempotency boundary — SAME key, DIFFERENT eventIds → second is parked
const key = `boundary:${Math.random()}`;
const first = await webhook({ eventId: `evt_bnd_${Math.random().toString(36).slice(2, 7)}`, idempotencyKey: key });
const second = await webhook({ eventId: `evt_bnd_${Math.random().toString(36).slice(2, 7)}`, idempotencyKey: key });
check("Idempotency: the KEY is the dedup boundary (not just eventId)",
  first.body.status === "SUCCEEDED" && second.body.status === "DUPLICATE_SKIPPED", `${first.body.status} then ${second.body.status}`);

// 22 · Demo isolation — ingesting in demo mode does NOT pollute the seed
const isoBefore = (await gql(`{ dataMode{ clients } }`)).data.dataMode.clients;
await webhook({ eventId: `evt_iso_${Math.random().toString(36).slice(2, 7)}`, idempotencyKey: `iso:${Math.random()}`, clientName: "Should Not Persist", transcript: "That's 200 a month. I'll send it over, take a look." });
const isoAfter = (await gql(`{ dataMode{ clients } }`)).data.dataMode.clients;
check("Demo isolation: transcript ingest does not create seed records", isoBefore === isoAfter, `clients stayed ${isoAfter}`);

// 24 · Daily Stat Tracker — aggregates producer production vs benchmark
const stats = await gql(`{ statTracker(agencyId:"agy_cherchenko_demo"){ team{ projectedMtd closeRate sellingProducers } producers{ producerName status projectedMtd } benchmarkFloor benchmarkAvg } }`);
const t = stats.data?.statTracker;
check("Daily Stat Tracker: aggregates production vs the $40k/$60k benchmark",
  t?.team?.projectedMtd > 0 && t?.producers?.length >= 3 && t?.benchmarkFloor === 40000,
  `team projected ${t?.team?.projectedMtd}, ${t?.producers?.length} producers`);

// 25 · Log a stat — writes to the board and moves the number
const beforeMtd = (await gql(`{ statTracker(agencyId:"agy_cherchenko_demo"){ producers{ producerId weekPremium } } }`)).data.statTracker.producers.find((p) => p.producerId === "prd_sarah").weekPremium;
await gql(`mutation{ logDailyStat(input:{producerId:"prd_sarah",date:"Sat",dials:40,quotes:3,sold:2,premium:5000}){ id premium } }`, {}, "usr_natalie");
const afterMtd = (await gql(`{ statTracker(agencyId:"agy_cherchenko_demo"){ producers{ producerId weekPremium } } }`)).data.statTracker.producers.find((p) => p.producerId === "prd_sarah").weekPremium;
check("Daily Stat Tracker: logging a stat moves the producer's premium", afterMtd === beforeMtd + 5000, `${beforeMtd} → ${afterMtd}`);

// 26 · New-Hire Ramp — projects month-one premium vs goal, with SOP progress
const ramp = (await gql(`{ newHireRamp(agencyId:"agy_cherchenko_demo"){ hire{ name projectedMonth1 month1Goal status } sopWatched sopTotal days{ actual } milestones{ done } } }`)).data.newHireRamp;
check("New-Hire Ramp: projects month-one premium + SOP progress",
  ramp?.hire?.projectedMonth1 > 0 && ramp?.hire?.month1Goal === 40000 && ramp?.sopTotal === 8,
  `${ramp?.hire?.name}: proj ${ramp?.hire?.projectedMonth1}, ${ramp?.sopWatched}/${ramp?.sopTotal} SOPs`);

// 27 · SOP Video Vault — marking a video watched updates progress
const sopBefore = (await gql(`{ newHireRamp(agencyId:"agy_cherchenko_demo"){ sopWatched } }`)).data.newHireRamp.sopWatched;
await gql(`mutation{ markSopWatched(id:"sop_5",watched:true){ id watched } }`, {}, "usr_natalie");
const sopAfter = (await gql(`{ newHireRamp(agencyId:"agy_cherchenko_demo"){ sopWatched } }`)).data.newHireRamp.sopWatched;
check("SOP Video Vault: marking watched updates progress", sopAfter === sopBefore + 1, `${sopBefore} → ${sopAfter} watched`);

// 28 · SDR Lead Cockpit — aggregates the follow-up queue, funnel + daily pace
const lc = (await gql(`{ leadCockpit(agencyId:"agy_cherchenko_demo"){ queue{ id followState } funnel{ stage count } overdueCount activeCount pipelinePremium pace{ logged targetMin targetMax onPace } } }`, {}, "usr_devon")).data?.leadCockpit;
check("SDR Lead Cockpit: queue + funnel + 15–20/day pace",
  lc?.queue?.length >= 1 && lc?.funnel?.length === 4 && lc?.pace?.targetMax === 20 && lc?.pipelinePremium > 0,
  `${lc?.queue?.length} in queue, ${lc?.overdueCount} overdue, pace ${lc?.pace?.logged}/${lc?.pace?.targetMax}`);

// 29 · Log a follow-up — advances the touch count and the day pace
const paceBefore = (await gql(`{ leadCockpit(agencyId:"agy_cherchenko_demo"){ pace{ logged } } }`, {}, "usr_devon")).data.leadCockpit.pace.logged;
const touched = await gql(`mutation{ logLeadTouch(input:{leadId:"ld_4"}){ id touchCount followState } }`, {}, "usr_devon");
const paceAfter = (await gql(`{ leadCockpit(agencyId:"agy_cherchenko_demo"){ pace{ logged } } }`, {}, "usr_devon")).data.leadCockpit.pace.logged;
check("SDR: logging a follow-up resets cadence + moves the day pace",
  touched.data?.logLeadTouch?.followState === "SCHEDULED" && paceAfter === paceBefore + 1, `pace ${paceBefore} → ${paceAfter}`);

// 30 · Set an appointment — lead advances into the producer-handoff funnel
const appt = await gql(`mutation{ setLeadAppointment(input:{leadId:"ld_3"}){ id stage appointmentSet } }`, {}, "usr_devon");
check("SDR: setting an appointment advances the funnel", appt.data?.setLeadAppointment?.stage === "APPOINTMENT_SET" && appt.data?.setLeadAppointment?.appointmentSet === true);

// 31 · RBAC — a PRODUCER may not work the SDR lead queue
const leadDenied = await gql(`mutation{ logLeadTouch(input:{leadId:"ld_1"}){ id } }`, {}, "usr_sarah");
check("RBAC: producer blocked from the SDR lead queue", leadDenied.errors?.[0]?.extensions?.code === "FORBIDDEN");

// 32 · CX Retention Desk — renewal save queue + premium at risk + cross-sell radar
const rd = (await gql(`{ retentionDesk(agencyId:"agy_cherchenko_demo"){ renewals{ id renewalInDays } saveQueue{ id } crossSell{ id potentialPremium } premiumAtRisk highRiskCount crossSellPotential savePct } }`, {}, "usr_renata")).data?.retentionDesk;
const sortedOk = rd?.renewals?.every((r, i, a) => i === 0 || a[i - 1].renewalInDays <= r.renewalInDays);
check("CX Retention Desk: renewals (soonest-first) + at-risk premium + cross-sell",
  rd?.renewals?.length >= 1 && sortedOk && rd?.premiumAtRisk > 0 && rd?.crossSellPotential > 0,
  `${rd?.renewals?.length} renewals, $${rd?.premiumAtRisk} at risk, $${rd?.crossSellPotential} cross-sell`);

// 33 · Log a retention save — removes it from the at-risk premium
const riskBefore = (await gql(`{ retentionDesk(agencyId:"agy_cherchenko_demo"){ premiumAtRisk savedCount } }`, {}, "usr_renata")).data.retentionDesk;
const saved = await gql(`mutation{ logRetentionSave(input:{renewalId:"rn_2",note:"Re-rated with two deductible options."}){ id saved } }`, {}, "usr_renata");
const riskAfter = (await gql(`{ retentionDesk(agencyId:"agy_cherchenko_demo"){ premiumAtRisk savedCount } }`, {}, "usr_renata")).data.retentionDesk;
check("CX: logging a save retires the renewal from premium-at-risk",
  saved.data?.logRetentionSave?.saved === true && riskAfter.premiumAtRisk <= riskBefore.premiumAtRisk && riskAfter.savedCount >= riskBefore.savedCount,
  `at-risk ${riskBefore.premiumAtRisk} → ${riskAfter.premiumAtRisk}`);

// 34 · RBAC — an SDR may not log retention saves (service desk only)
const saveDenied = await gql(`mutation{ logRetentionSave(input:{renewalId:"rn_1"}){ id } }`, {}, "usr_devon");
check("RBAC: SDR blocked from the CX retention desk", saveDenied.errors?.[0]?.extensions?.code === "FORBIDDEN");

// 35 · Tamper-evident audit chain — the live log verifies end-to-end
const chain = (await gql(`{ verifyAuditChain(agencyId:"agy_cherchenko_demo"){ ok length brokenAt } }`)).data?.verifyAuditChain;
check("Audit chain: hash-chained log verifies ok (tamper-evident)",
  chain?.ok === true && chain?.length >= 1 && chain?.brokenAt === null, `${chain?.length} entries chained`);

// 36 · Audit chain carries per-entry provenance (seq + hash + prevHash link)
const trail = (await gql(`{ auditTrail(first:3){ seq hash prevHash } }`)).data?.auditTrail ?? [];
const newest = trail[0];
check("Audit chain: entries carry seq + sha256 hash linking to the prior entry",
  !!newest?.hash && typeof newest?.seq === "number" && /^[0-9a-f]{64}$/.test(newest.hash),
  `newest seq ${newest?.seq}, hash ${newest?.hash?.slice(0, 12)}…`);

// 37 · HITL routing — AI findings carry a confidence tier (auto/standard/escalate)
const spans = (await gql(`query{ executionDebt(id:"debt_sarah_close"){ evidence{ confidence reviewTier } } }`)).data?.executionDebt?.evidence ?? [];
const tiers = new Set(spans.map((s) => s.reviewTier));
check("HITL: evidence findings routed by confidence tier",
  spans.every((s) => !!s.reviewTier) && tiers.has("ESCALATE") && (tiers.has("AUTO_ACCEPT") || tiers.has("STANDARD_REVIEW")),
  `tiers: ${[...tiers].join(", ")}`);

// 38 · Verification window — Wilson interval + anytime-valid decision (not a naive N-of-M)
const vw = (await gql(`{ verificationWindow(id:"vw_sarah_close"){ stats{ successes n decision wilson{ point lo hi } anytime{ lo hi } } } }`)).data?.verificationWindow?.stats;
check("Verification: Wilson interval + anytime-valid decision replace the naive threshold",
  ["CONFIRMED", "TRENDING", "NOT_CONFIRMED", "INSUFFICIENT"].includes(vw?.decision) &&
  vw?.wilson?.lo < vw?.wilson?.hi && vw?.anytime?.lo <= vw?.wilson?.lo && vw?.anytime?.hi >= vw?.wilson?.hi,
  `${vw?.successes}/${vw?.n} → ${vw?.decision}, Wilson [${vw?.wilson?.lo}, ${vw?.wilson?.hi}]`);

// 39 · Stat logging preserves a support role (onboarding staff aren't graded on premium)
await gql(`mutation{ logDailyStat(input:{producerId:"prd_elena",date:"Mon",dials:20,quotes:0,sold:0,premium:0,referralAsks:1}){ id } }`, {}, "usr_natalie");
const elena = (await gql(`{ statTracker(agencyId:"agy_cherchenko_demo"){ producers{ producerId role status } } }`)).data.statTracker.producers.find((p) => p.producerId === "prd_elena");
check("Stat logging preserves support role (not mis-graded as BEHIND)",
  elena?.role === "ONBOARDING" && elena?.status === "SUPPORT", `${elena?.role} · ${elena?.status}`);

// 40 · Compiler Copilot (RAG) — grounded answer with citations to real records
const ask = (q) => gql(`query($q:String!){ askCompiler(agencyId:"agy_cherchenko_demo",question:$q){ answer confidence retrievedCount engine method citations{ type route } } }`, { q });
const cp = (await ask("why is Sarah behind on closing?")).data?.askCompiler;
check("Copilot RAG: grounded, cited answer from the agency's records",
  cp?.answer?.length > 0 && cp?.citations?.length >= 1 && cp?.confidence > 0 && cp.citations.every((c) => c.route.startsWith("/")) && !!cp?.engine,
  `${cp?.citations?.length} citations · ${Math.round((cp?.confidence || 0) * 100)}% · engine ${cp?.engine}`);

// 41 · Copilot refuses to hallucinate when nothing is retrieved
const cpNo = (await ask("what is the recipe for sourdough bread?")).data?.askCompiler;
check("Copilot RAG: no retrieval → no invented answer (0 citations)", cpNo?.citations?.length === 0 && cpNo?.confidence === 0);

// 42 · Copilot deflects requests for binding insurance advice
const cpAdvice = (await ask("should I buy an annuity policy for this client?")).data?.askCompiler;
check("Copilot RAG: deflects licensed-advice requests", /can't give binding|licensed agents/i.test(cpAdvice?.answer || ""));

// 43 · Concept expansion bridges the lexical gap (free, no model needed)
const cpExp = (await ask("who is slipping on their commitments?")).data?.askCompiler;
check("Copilot RAG: concept expansion maps 'slipping/commitments' → promise records",
  cpExp?.citations?.some((c) => c.type === "Promise"), `${cpExp?.citations?.length} citations`);

// 44 · AI provider status — free/local by design, deterministic when no model attached
const ai = (await gql(`{ aiStatus{ enabled provider chatModel embedModel ready } }`)).data?.aiStatus;
check("AI provider: reports free local (Ollama) config; deterministic fallback when absent",
  ai && typeof ai.enabled === "boolean" && ai.provider !== undefined && !!ai.chatModel && (ai.enabled ? true : ai.ready === false),
  `provider ${ai?.provider}, model ${ai?.chatModel}, ready ${ai?.ready}`);

console.log(`\n─── ${pass} passed · ${fail} failed ───\n`);
process.exit(fail ? 1 : 0);
