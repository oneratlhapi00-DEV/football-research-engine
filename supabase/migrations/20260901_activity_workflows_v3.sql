alter table public.bookmaker_odds
  add column if not exists is_verified boolean not null default false,
  add column if not exists source_url text;

alter table public.bets
  add column if not exists final_score text,
  add column if not exists audit_notes text,
  add column if not exists error_classification text,
  add column if not exists settled_at timestamptz;

alter table public.bets
  drop constraint if exists bets_result_check;

alter table public.bets
  add constraint bets_result_check check (
    result is null or result in ('pending', 'win', 'loss', 'push', 'void')
  );

alter table public.bets
  drop constraint if exists bets_error_classification_check;

alter table public.bets
  add constraint bets_error_classification_check check (
    error_classification is null or error_classification in (
      'data', 'team_news', 'model', 'tactics', 'execution',
      'correlation', 'variance'
    )
  );

create index if not exists bookmaker_odds_run_idx
  on public.bookmaker_odds(research_run_id);

create index if not exists value_results_run_idx
  on public.value_results(research_run_id);

create index if not exists bets_fixture_placed_idx
  on public.bets(fixture_id, placed_at desc);
