-- ─────────────────────────────────────────────────────────────────────────────
-- Real PostgreSQL schema for the ISL Performance Compiler.
-- Every root entity carries agency_id (tenant boundary). Core domain objects
-- are stored as (id, agency_id, [status], data jsonb) document rows — an
-- idiomatic Postgres pattern that keeps the flexible domain shape while staying
-- queryable via jsonb operators and indexed by tenant + status. The audit log
-- is fully normalized to show relational modeling and enable GROUP BY reporting.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists agency        (id text primary key, agency_id text not null, data jsonb not null);
create table if not exists app_user       (id text primary key, agency_id text not null, data jsonb not null);
create table if not exists producer        (id text primary key, agency_id text not null, data jsonb not null);
create table if not exists client          (id text primary key, agency_id text not null, stage text, data jsonb not null);
create table if not exists agency_promise  (id text primary key, agency_id text not null, status text, data jsonb not null);
create table if not exists evidence_span   (id text primary key, agency_id text not null, approval_state text, data jsonb not null);
create table if not exists execution_debt  (id text primary key, agency_id text not null, status text, data jsonb not null);
create table if not exists execution_sprint(id text primary key, agency_id text not null, status text, idempotency_key text, data jsonb not null);
create table if not exists verification_window (id text primary key, agency_id text not null, data jsonb not null);
create table if not exists outcome_snapshot (id text primary key, agency_id text not null, data jsonb not null);
create table if not exists playbook        (id text primary key, agency_id text not null, current_version text, data jsonb not null);
create table if not exists processing_job  (id text primary key, agency_id text not null, status text, event_id text, idempotency_key text, data jsonb not null);
create table if not exists daily_stat      (id text primary key, agency_id text not null, producer_id text, stat_date text, data jsonb not null);
create table if not exists sop_video       (id text primary key, agency_id text not null, watched boolean, data jsonb not null);
create table if not exists lead            (id text primary key, agency_id text not null, stage text, data jsonb not null);
create table if not exists renewal         (id text primary key, agency_id text not null, risk_level text, saved boolean, data jsonb not null);
create table if not exists cross_sell      (id text primary key, agency_id text not null, data jsonb not null);

-- Small key/value for counters (e.g. the sprint-creation count that proves idempotency).
create table if not exists meta (key text primary key, value jsonb not null);

-- Append-only, tamper-evident audit — normalized for reporting, plus a per-org
-- hash chain (seq + prev_hash + hash) so edits to any past row are detectable.
create table if not exists audit_event (
  id         text primary key,
  agency_id  text not null,
  at         text not null,
  actor      text not null,
  actor_type text not null check (actor_type in ('AI','HUMAN','SYSTEM')),
  action     text not null,
  target     text not null,
  detail     text,
  seq        int,
  prev_hash  text,
  hash       text
);
create index if not exists idx_audit_chain on audit_event (agency_id, seq);

-- Tenant + status indexes (the real access paths).
create index if not exists idx_client_tenant    on client (agency_id, stage);
create index if not exists idx_promise_status    on agency_promise (agency_id, status);
create index if not exists idx_evidence_state    on evidence_span (agency_id, approval_state);
create index if not exists idx_debt_status       on execution_debt (agency_id, status);
create index if not exists idx_sprint_key        on execution_sprint (idempotency_key);
create index if not exists idx_job_key           on processing_job (idempotency_key);
create index if not exists idx_job_event         on processing_job (event_id);
create index if not exists idx_audit_tenant      on audit_event (agency_id, action);
create index if not exists idx_lead_tenant       on lead (agency_id, stage);
create index if not exists idx_renewal_tenant    on renewal (agency_id, risk_level);

-- Idempotency guarantees as real UNIQUE constraints.
create unique index if not exists uq_sprint_idem on execution_sprint (idempotency_key);
