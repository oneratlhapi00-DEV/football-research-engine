alter table public.research_runs
  add column if not exists provider_response_id text,
  add column if not exists error_message text,
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.research_runs
  drop constraint if exists research_runs_status_check;

alter table public.research_runs
  add constraint research_runs_status_check check (
    research_status in ('pending', 'running', 'completed', 'failed', 'cancelled')
  );

alter table public.team_news
  add column if not exists research_run_id uuid
  references public.research_runs(id) on delete cascade;

alter table public.h2h_statistics
  add column if not exists research_run_id uuid
  references public.research_runs(id) on delete cascade;

alter table public.bookmaker_odds
  add column if not exists research_run_id uuid
  references public.research_runs(id) on delete cascade;

alter table public.value_results
  add column if not exists research_run_id uuid
  references public.research_runs(id) on delete cascade;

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
