-- ─────────────────────────────────────────────────────────────────────────────
-- ISL Performance Compiler — PostgreSQL schema (design artifact)
-- Tenant-ready: every root table carries agency_id; row-level security policies
-- scope all access by tenant. Append-only audit; idempotent event processing.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pgcrypto;

-- ── Tenancy & identity ───────────────────────────────────────────────────────

create table agency (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  location      text,
  states        text[] not null default '{}',
  product_lines text[] not null default '{}',
  plan          text not null default 'PILOT' check (plan in ('PILOT','GROWTH','ENTERPRISE')),
  created_at    timestamptz not null default now()
);

create table app_user (
  id         uuid primary key default gen_random_uuid(),
  agency_id  uuid not null references agency(id),
  name       text not null,
  email      citext unique,
  title      text,
  created_at timestamptz not null default now()
);

create table role (
  id   smallint primary key,
  key  text unique not null -- OWNER | TEAM_LEAD | PRODUCER | SERVICE | ONBOARDING
);

create table user_role (
  user_id uuid references app_user(id),
  role_id smallint references role(id),
  primary key (user_id, role_id)
);

-- ── Clients & continuity ─────────────────────────────────────────────────────

create table client (
  id                 uuid primary key default gen_random_uuid(),
  agency_id          uuid not null references agency(id),
  full_name          text not null,
  stage              text not null check (stage in ('QUOTE','INTAKE_COMPLETE','PENDING_DECISION','ONBOARDING','ACTIVE')),
  reason_for_contact text,
  continuity_risk    boolean not null default false,
  risk_reason        text,
  created_at         timestamptz not null default now()
);

create table client_preference (
  client_id uuid primary key references client(id),
  channel   text not null check (channel in ('EMAIL','TEXT','CALL')),
  note      text
);

create table client_journey (
  id        uuid primary key default gen_random_uuid(),
  client_id uuid not null references client(id),
  label     text not null,
  detail    text,
  state     text not null check (state in ('done','current','next')),
  occurred_at timestamptz,
  position  int not null
);

create table interaction (
  id         uuid primary key default gen_random_uuid(),
  agency_id  uuid not null references agency(id),
  client_id  uuid not null references client(id),
  user_id    uuid references app_user(id),
  kind       text not null, -- CALL | TEXT | EMAIL | DOCUMENT_UPLOAD
  occurred_at timestamptz not null default now(),
  metadata   jsonb not null default '{}'
);

create table continuity_capsule (
  client_id        uuid primary key references client(id),
  emotional_state  text,
  current_concern  text,
  open_questions   jsonb not null default '[]',
  next_best_action text,
  handoff_warning  text,
  updated_at       timestamptz not null default now(),
  approved_by      uuid references app_user(id)
);

create table conversation_summary (
  id           uuid primary key default gen_random_uuid(),
  call_id      uuid not null,
  client_id    uuid not null references client(id),
  summary      text not null,
  extracted_by text not null check (extracted_by in ('AI','HUMAN')),
  confidence   numeric(4,3),
  approved_by  uuid references app_user(id),
  created_at   timestamptz not null default now()
);

-- ── Promises ─────────────────────────────────────────────────────────────────

create table agency_promise (
  id               uuid primary key default gen_random_uuid(),
  agency_id        uuid not null references agency(id),
  client_id        uuid not null references client(id),
  owner_id         uuid not null references app_user(id),
  text             text not null,
  due_at           timestamptz not null,
  status           text not null default 'OPEN'
                   check (status in ('OPEN','DUE_SOON','OVERDUE','FULFILLED','ESCALATED')),
  source_call_id   uuid,
  source_quote     text,          -- exact transcript quote, preserved
  confidence       numeric(4,3),  -- extraction confidence
  escalation       text,
  completion_proof text,
  verified_by      uuid references app_user(id),
  created_at       timestamptz not null default now()
);
create index on agency_promise (agency_id, status, due_at);

-- ── Calls & evidence ─────────────────────────────────────────────────────────

create table producer (
  id            uuid primary key default gen_random_uuid(),
  agency_id     uuid not null references agency(id),
  user_id       uuid not null references app_user(id),
  tenure_months int,
  created_at    timestamptz not null default now()
);

create table call (
  id          uuid primary key default gen_random_uuid(),
  agency_id   uuid not null references agency(id),
  producer_id uuid references producer(id),
  client_id   uuid references client(id),
  call_type   text not null check (call_type in ('QUOTE_PRESENTATION','FOLLOW_UP','SERVICE','ONBOARDING')),
  source      text not null default 'CALLJOYNA_EVENT',
  external_id text,               -- CallJoyna call id
  comparable  boolean,            -- eligible for verification windows
  occurred_at timestamptz not null,
  duration_s  int
);
create unique index on call (agency_id, external_id);

create table transcript (
  call_id    uuid primary key references call(id),
  body       jsonb not null,      -- timestamped segments
  created_at timestamptz not null default now()
);

create table behavior_definition (
  id          uuid primary key default gen_random_uuid(),
  key         text unique not null, -- e.g. direct_close_after_cost
  name        text not null,
  description text,
  playbook_id uuid
);

create table evidence_span (
  id                uuid primary key default gen_random_uuid(),
  call_id           uuid not null references call(id),
  behavior_id       uuid not null references behavior_definition(id),
  start_ts          int,           -- seconds into call
  snippet           text not null, -- exact transcript span
  expected_behavior text,
  observed_behavior text,
  missing_element   text,
  confidence        numeric(4,3) not null,
  playbook_version  text not null, -- version scored against — always cited
  approval_state    text not null default 'PENDING'
                    check (approval_state in ('PENDING','APPROVED','EDITED','REJECTED')),
  coaching_note     text,
  reviewed_by       uuid references app_user(id),
  created_at        timestamptz not null default now()
);

create table behavior_finding (
  id           uuid primary key default gen_random_uuid(),
  agency_id    uuid not null references agency(id),
  producer_id  uuid not null references producer(id),
  behavior_id  uuid not null references behavior_definition(id),
  window_size  int not null,      -- e.g. 7 comparable calls
  hit_count    int not null,      -- e.g. 5 showed the gap
  created_at   timestamptz not null default now()
);

create table execution_debt (
  id                    uuid primary key default gen_random_uuid(),
  agency_id             uuid not null references agency(id),
  producer_id           uuid not null references producer(id),
  finding_id            uuid not null references behavior_finding(id),
  behavior_gap          text not null,
  pattern               text,
  urgency               text not null check (urgency in ('HIGH','MEDIUM','LOW')),
  status                text not null default 'DETECTED'
                        check (status in ('DETECTED','SPRINT_ASSIGNED','VERIFYING','RESOLVED')),
  recommended_sprint_id uuid,
  detected_at           timestamptz not null default now()
);

-- ── Playbooks & training ─────────────────────────────────────────────────────

create table playbook (
  id                        uuid primary key default gen_random_uuid(),
  key                       text unique not null,
  name                      text not null,
  role                      text,
  call_type                 text,
  products                  text[] not null default '{}',
  category                  text,
  manager_approval_required boolean not null default true
);

create table playbook_version (
  id            uuid primary key default gen_random_uuid(),
  playbook_id   uuid not null references playbook(id),
  version       text not null,
  status        text not null check (status in ('DRAFT','PUBLISHED','DEPRECATED')),
  expected_behavior text not null,
  failure_examples  jsonb not null default '[]',
  success_examples  jsonb not null default '[]',
  verification_rule text,
  changelog     text,
  author_id     uuid references app_user(id),
  published_at  timestamptz,
  unique (playbook_id, version)
);

create table agency_playbook (
  agency_id      uuid references agency(id),
  playbook_id    uuid references playbook(id),
  pinned_version text,             -- tenant may pin; null = latest published
  enabled        boolean not null default true,
  primary key (agency_id, playbook_id)
);

create table training_asset (
  id       uuid primary key default gen_random_uuid(),
  title    text not null,
  source   text not null check (source in ('ISL_MASTERCLASS','SOP_VAULT','ROLE_PLAY')),
  url      text,                  -- linked, never hosted — no content duplication
  duration text
);

-- ── Sprints & verification ───────────────────────────────────────────────────

create table execution_sprint (
  id                uuid primary key default gen_random_uuid(),
  agency_id         uuid not null references agency(id),
  producer_id       uuid not null references producer(id),
  debt_id           uuid references execution_debt(id),
  name              text not null,
  issue             text,
  playbook_id       uuid references playbook(id),
  playbook_version  text not null,
  role_play_prompt  text,
  success_threshold text,
  status            text not null default 'PENDING_APPROVAL'
                    check (status in ('PENDING_APPROVAL','ACTIVE','VERIFYING','COMPLETED')),
  approved_by       uuid references app_user(id),
  approved_at       timestamptz,
  idempotency_key   text not null, -- source event + behavior + producer
  created_at        timestamptz not null default now()
);
-- The idempotency guarantee: one sprint per (event, behavior, producer).
create unique index execution_sprint_idem on execution_sprint (idempotency_key);

create table sprint_training_asset (
  sprint_id uuid references execution_sprint(id),
  asset_id  uuid references training_asset(id),
  primary key (sprint_id, asset_id)
);

create table verification_window (
  id                  uuid primary key default gen_random_uuid(),
  sprint_id           uuid not null references execution_sprint(id),
  behavior_id         uuid not null references behavior_definition(id),
  required_call_count int not null default 5,
  success_threshold   int not null default 4,
  status              text not null default 'OPEN' check (status in ('OPEN','MET','MISSED'))
);

create table verification_call (
  id                 uuid primary key default gen_random_uuid(),
  window_id          uuid not null references verification_window(id),
  call_id            uuid references call(id),
  comparable         boolean,
  behavior_present   boolean,
  evidence_snippet   text,
  confidence         numeric(4,3),
  manager_correction text,          -- human override, audited
  state              text not null default 'AWAITING_CALL'
                     check (state in ('VERIFIED','PROMISING_SIGNAL','NOT_IMPROVED',
                                      'INSUFFICIENT_EVIDENCE','NEEDS_MANAGER_REVIEW','AWAITING_CALL'))
);

create table outcome_snapshot (
  id            uuid primary key default gen_random_uuid(),
  sprint_id     uuid not null references execution_sprint(id),
  period_before daterange,
  period_after  daterange,
  metrics       jsonb not null,    -- [{label, before, after, unit}]
  caveat        text not null default 'Associated movement, not automatic causation.',
  created_at    timestamptz not null default now()
);

-- ── Event processing & audit ─────────────────────────────────────────────────

create table processing_job (
  id              uuid primary key default gen_random_uuid(),
  agency_id       uuid not null references agency(id),
  event_type      text not null,   -- e.g. calljoyna.call.analyzed
  event_id        text not null,
  idempotency_key text not null,
  status          text not null default 'RECEIVED'
                  check (status in ('RECEIVED','RUNNING','SUCCEEDED','FAILED',
                                    'RETRY_QUEUED','REPLAYED','DUPLICATE_SKIPPED')),
  attempts        int not null default 0,
  last_error      text,
  payload         jsonb not null,
  received_at     timestamptz not null default now()
);
-- Duplicate deliveries (sender retry after timeout) are parked, not reprocessed.
create unique index processing_job_idem on processing_job (idempotency_key);

create table job_timeline (
  id      bigserial primary key,
  job_id  uuid not null references processing_job(id),
  at      timestamptz not null default now(),
  kind    text not null check (kind in ('info','error','warn','success')),
  label   text not null
);

create table audit_event (
  id         bigserial primary key,
  agency_id  uuid not null references agency(id),
  at         timestamptz not null default now(),
  actor_id   uuid references app_user(id),
  actor_type text not null check (actor_type in ('AI','HUMAN','SYSTEM')),
  action     text not null,       -- FINDING_APPROVED, SPRINT_APPROVED, JOB_REPLAYED, ...
  target     text not null,
  detail     text
);
-- Append-only: no UPDATE/DELETE grants on audit_event.

-- ── Row-level security (tenant isolation) ────────────────────────────────────

alter table client enable row level security;
create policy tenant_isolation on client
  using (agency_id = current_setting('app.agency_id')::uuid);
-- (repeated for every tenant-scoped table)
