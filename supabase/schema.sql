create extension if not exists "pgcrypto";

create table if not exists public.fixtures (
  id uuid primary key default gen_random_uuid(),
  home_team text not null,
  away_team text not null,
  competition text,
  kickoff timestamptz,
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.research_runs (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_status text not null default 'pending',
  data_quality numeric check (data_quality between 0 and 1),
  research_summary jsonb,
  model_version text,
  provider_response_id text,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint research_runs_status_check check (
    research_status in ('pending', 'running', 'completed', 'failed', 'cancelled')
  )
);

create table if not exists public.research_sources (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  source_name text,
  source_url text not null,
  source_type text,
  reliability_score numeric check (reliability_score between 0 and 1),
  retrieved_at timestamptz not null default now()
);

create table if not exists public.team_statistics (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  team text not null,
  sample_type text not null default 'recent',
  matches integer,
  wins integer,
  draws integer,
  losses integer,
  goals_for numeric,
  goals_against numeric,
  avg_goals_for numeric,
  avg_goals_against numeric,
  avg_xg numeric,
  avg_xga numeric,
  btts_rate numeric,
  over_15_rate numeric,
  over_25_rate numeric,
  under_35_rate numeric,
  avg_corners_for numeric,
  avg_corners_against numeric,
  avg_cards numeric,
  confidence numeric check (confidence between 0 and 1),
  created_at timestamptz not null default now()
);

create table if not exists public.team_news (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  team text,
  player_name text,
  news_type text,
  status text,
  description text,
  source_url text,
  confidence numeric check (confidence between 0 and 1),
  created_at timestamptz not null default now()
);

create table if not exists public.h2h_statistics (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  matches integer,
  home_wins integer,
  draws integer,
  away_wins integer,
  avg_goals numeric,
  btts_rate numeric,
  over_25_rate numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  market text not null,
  selection text not null,
  probability numeric not null check (probability between 0 and 1),
  fair_odds numeric,
  confidence numeric check (confidence between 0 and 1),
  model_version text,
  created_at timestamptz not null default now()
);

create table if not exists public.bookmaker_odds (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  bookmaker text not null,
  jurisdiction text,
  market text not null,
  selection text not null,
  line numeric,
  odds numeric not null check (odds > 1),
  is_verified boolean not null default false,
  source_url text,
  recorded_at timestamptz not null default now()
);

create table if not exists public.value_results (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  research_run_id uuid references public.research_runs(id) on delete cascade,
  market text not null,
  selection text not null,
  probability numeric check (probability between 0 and 1),
  fair_odds numeric,
  bookmaker_odds numeric,
  expected_value numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.bets (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid references public.fixtures(id) on delete set null,
  market text not null,
  selection text not null,
  odds numeric check (odds > 1),
  stake numeric check (stake >= 0),
  result text check (result is null or result in ('pending', 'win', 'loss', 'push', 'void')),
  profit numeric,
  final_score text,
  audit_notes text,
  error_classification text check (
    error_classification is null or error_classification in (
      'data', 'team_news', 'model', 'tactics', 'execution',
      'correlation', 'variance'
    )
  ),
  settled_at timestamptz,
  placed_at timestamptz not null default now()
);

create index if not exists research_runs_fixture_idx
  on public.research_runs(fixture_id);
create unique index if not exists research_runs_one_active_per_fixture_idx
  on public.research_runs(fixture_id)
  where research_status in ('pending', 'running');
create unique index if not exists research_runs_provider_response_idx
  on public.research_runs(provider_response_id)
  where provider_response_id is not null;
create index if not exists research_sources_run_idx
  on public.research_sources(research_run_id);
create index if not exists team_statistics_run_idx
  on public.team_statistics(research_run_id);
create index if not exists team_news_run_idx
  on public.team_news(research_run_id);
create index if not exists h2h_statistics_run_idx
  on public.h2h_statistics(research_run_id);
create index if not exists predictions_run_idx
  on public.predictions(research_run_id);
create index if not exists predictions_fixture_idx
  on public.predictions(fixture_id);
create index if not exists bookmaker_odds_fixture_recorded_idx
  on public.bookmaker_odds(fixture_id, recorded_at desc);
create index if not exists bookmaker_odds_run_idx
  on public.bookmaker_odds(research_run_id);
create index if not exists value_results_run_idx
  on public.value_results(research_run_id);
create index if not exists bets_fixture_placed_idx
  on public.bets(fixture_id, placed_at desc);

alter table public.fixtures enable row level security;
alter table public.research_runs enable row level security;
alter table public.research_sources enable row level security;
alter table public.team_statistics enable row level security;
alter table public.team_news enable row level security;
alter table public.h2h_statistics enable row level security;
alter table public.predictions enable row level security;
alter table public.bookmaker_odds enable row level security;
alter table public.value_results enable row level security;
alter table public.bets enable row level security;

revoke all on public.fixtures from anon, authenticated;
revoke all on public.research_runs from anon, authenticated;
revoke all on public.research_sources from anon, authenticated;
revoke all on public.team_statistics from anon, authenticated;
revoke all on public.team_news from anon, authenticated;
revoke all on public.h2h_statistics from anon, authenticated;
revoke all on public.predictions from anon, authenticated;
revoke all on public.bookmaker_odds from anon, authenticated;
revoke all on public.value_results from anon, authenticated;
revoke all on public.bets from anon, authenticated;

grant select, insert, update, delete on public.fixtures to service_role;
grant select, insert, update, delete on public.research_runs to service_role;
grant select, insert, update, delete on public.research_sources to service_role;
grant select, insert, update, delete on public.team_statistics to service_role;
grant select, insert, update, delete on public.team_news to service_role;
grant select, insert, update, delete on public.h2h_statistics to service_role;
grant select, insert, update, delete on public.predictions to service_role;
grant select, insert, update, delete on public.bookmaker_odds to service_role;
grant select, insert, update, delete on public.value_results to service_role;
grant select, insert, update, delete on public.bets to service_role;
