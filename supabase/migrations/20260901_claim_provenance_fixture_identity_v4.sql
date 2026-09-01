alter table public.fixtures
  add column if not exists canonical_home_team text,
  add column if not exists canonical_away_team text,
  add column if not exists canonical_competition text,
  add column if not exists venue text,
  add column if not exists identity_status text not null default 'unresolved',
  add column if not exists identity_confidence numeric,
  add column if not exists identity_notes text,
  add column if not exists identity_source_urls text[] not null default '{}'::text[],
  add column if not exists identity_resolved_at timestamptz;

alter table public.fixtures
  drop constraint if exists fixtures_identity_status_check;
alter table public.fixtures
  add constraint fixtures_identity_status_check check (
    identity_status in ('unresolved', 'resolved', 'ambiguous', 'not_found')
  );
alter table public.fixtures
  drop constraint if exists fixtures_identity_confidence_check;
alter table public.fixtures
  add constraint fixtures_identity_confidence_check check (
    identity_confidence is null or identity_confidence between 0 and 1
  );

alter table public.research_sources
  add column if not exists purpose text,
  add column if not exists ledger_verified boolean not null default false;

create table if not exists public.research_claims (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid not null references public.research_runs(id) on delete cascade,
  claim_key text not null,
  subject text not null,
  claim_type text not null,
  statement text not null,
  value_text text,
  value_number numeric,
  value_unit text,
  sample_definition text,
  source_id uuid references public.research_sources(id) on delete cascade,
  source_url text,
  evidence_status text not null,
  confidence numeric,
  retrieved_at timestamptz not null default now(),
  constraint research_claims_evidence_status_check check (
    evidence_status in ('supported', 'unsupported', 'conflicting')
  ),
  constraint research_claims_confidence_check check (
    confidence is null or confidence between 0 and 1
  ),
  constraint research_claims_supported_source_check check (
    evidence_status <> 'supported'
    or (
      source_id is not null
      and source_url is not null
      and source_url ~ '^https://'
    )
  )
);

create index if not exists fixtures_identity_status_idx
  on public.fixtures(identity_status);
create index if not exists research_claims_fixture_idx
  on public.research_claims(fixture_id);
create index if not exists research_claims_run_idx
  on public.research_claims(research_run_id);
create index if not exists research_claims_source_idx
  on public.research_claims(source_id);
create index if not exists research_claims_key_idx
  on public.research_claims(research_run_id, claim_key);

alter table public.research_claims enable row level security;
revoke all on public.research_claims from anon, authenticated;
grant select, insert, update, delete on public.research_claims to service_role;
