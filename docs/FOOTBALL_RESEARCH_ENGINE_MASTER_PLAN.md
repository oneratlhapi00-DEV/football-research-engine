**FOOTBALL RESEARCH ENGINE**

**Master Engineering, Deep-Research, Red-Team and Delivery Plan**

*From functional prototype to evidence-traceable decision system*

**Prepared for:** One Ratlhapi

**Date:** 1 September 2026

**Baseline:** Owner-only production application, GitHub `main` at `e934705`, and open PR #1 at `b77e559`

**Revision:** 2.0 - connected GitHub, Vercel and Supabase architecture

**Decision:** Prioritize truthfulness, web-evidence traceability, reliability and calibration before market expansion

# Executive answer

The system is a useful workflow prototype, but it is not yet a validated betting decision engine. Its strongest parts are owner-only server-side access, protected secrets, structured research output, persistent runs, manual odds entry, a bet ledger and a post-match audit surface. Its weakest parts are the ones that determine whether a selection is genuinely valuable: fixture identity, numerical data provenance, model calibration, complete bookmaker quote provenance, uncertainty, selection-bias control and bankroll enforcement.

The correct plan is not to add more markets immediately. First, make the current product honest and reliable. Second, enforce live public web search as the only external football-information retrieval capability and store its raw, time-stamped evidence. Third, build and chronologically validate one narrow probability model in shadow mode. Fourth, allow a selection to become "qualified" only when an executable Botswana quote, a calibrated market-family model and a conservative positive-EV gate all pass. Expand to corners, cards and accumulators only after separate models and sufficient out-of-sample evidence exist.

This revision supersedes the earlier provider-first recommendation. No football-data API is a required dependency for Version 1 and no API may act as a hidden fallback. A licensed structured provider may be evaluated later as an explicit, separately approved enhancement, but the active retrieval contract remains web-only.

| **Immediate product decision:** relabel every current model output as **uncalibrated research only**, disable the "qualified" path, and remove the claim that an "EV LCB gate" is active until a lower-confidence-bound calculation actually exists. |
|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|

# Scope and assumptions

- The application remains a personal, owner-only research system for an adult user in Botswana.

- Betway Botswana is the primary execution book. Other feeds may be used as reference benchmarks but must retain their true jurisdiction.

- The Site does not place wagers and should not request sportsbook credentials, cookies or session tokens.

- Decimal odds, Botswana pula and Africa/Gaborone are the operating defaults.

- The target is trustworthy decision support, not a promise of profit or a high advertised hit rate.

- There is no arbitrary 65% probability minimum and no negative-EV allowance in the production gate. High hit rate is a ranking preference, not permission to accept a bad price. A candidate must have strictly positive conservative EV after uncertainty; otherwise it is `NO BET`.

- Singles are the default. Accumulators remain disabled until every leg independently qualifies and a reproducible positive-semidefinite correlation model produces the joint probability.

- Connected markets such as 1X2, totals and BTTS must come from one coherent score distribution. Corners and cards require separate data, models and calibration records.

- Existing code is treated as a production prototype; no destructive migration is assumed.

- Current fixture facts must come from live web retrieval performed for that research run. ChatGPT Memory and the server research policy may define what to investigate, but cannot supply current fixture evidence.

- The application separates three responsibilities: Research gathers sourced web evidence; Probability uses deterministic statistical code; Value compares model probability with exact bookmaker quotes. The language model must never invent or directly decide the final probability.

# Verified connected-system snapshot

Checked on 1 September 2026:

| Layer | Verified state | Role in the target system |
|---|---|---|
| GitHub | Private repository `oneratlhapi00-DEV/football-research-engine`; owner has admin and push access; `main` is the default branch | Source control, pull requests, CI, review history and release traceability |
| GitHub PR #1 | Open, mergeable PR `Enforce web-only deep research evidence` on `feature/web-only-deep-research`; 5 commits, 4 changed files | Mandatory web search, source-ledger validation, fail-closed retrieval and research-policy separation |
| Vercel | Project `football-research-engine` (`prj_a75OaQxGQY8S1oCB1NYuZMXdvLAq`) linked to the same GitHub repository on the connected Hobby team | Next.js deployment, preview environments, production routes, logs and rollback |
| Supabase | Project `biouuqvuqznvlioqvite` is `ACTIVE_HEALTHY` in `eu-west-1`, PostgreSQL 17 | PostgreSQL, owner data, evidence, research runs, forecasts, decisions, settlement and audit history |
| Current data | 15 public tables; RLS enabled on all listed tables; 5 fixture rows and 4 research-run rows | Existing prototype data to migrate non-destructively |

Current domain tables include `fixtures`, `research_runs`, `research_sources`, `team_statistics`, `team_news`, `h2h_statistics`, `predictions`, `bookmaker_odds`, `value_results`, `bets`, and owner/chat support tables.

The live Supabase advisors currently report informational no-policy RLS notices on research/betting tables, seven unindexed foreign keys, and performance warnings where several policies reevaluate `auth.*` functions per row. These are P0/P1 hardening items. RLS without a policy is acceptable for server-only denial-by-default access, but grants and intended access must be tested explicitly; it must not be mistaken for a complete authorization design.

## Delivery status

| Workstream | Status | Next gate |
|---|---|---|
| GitHub-Vercel-Supabase connection | Verified | Keep preview and production configuration separated |
| Initial schema and owner-only APIs | Prototype present | Migration, grants/RLS and behavioral test audit |
| Web-only research enforcement | Implemented on PR #1, not merged | Review checks and merge decision |
| Source-ledger URL validation | Implemented on PR #1 | Extend from source-level to claim-level provenance |
| Canonical fixture identity | Partial | Require competition, kickoff, venue, stable identity and confirmation |
| Probability model | Uncalibrated prototype | Chronological Dixon-Coles baseline and market benchmark |
| Conservative EV/uncertainty | Not implemented | Calibration, uncertainty estimate and server-only decision gate |
| Quote verification | Manual prototype | Jurisdiction-aware quote state machine |
| Bankroll and portfolio rules | Not enforced | Immutable ledger and server-side caps |
| Settlement, CLV and learning | Partial manual surface | Append-only settlement and exact closing-line comparison |
| CI and observability | Incomplete | Full workflow, advisor gates, runtime metrics and drift alerts |

```mermaid
flowchart TD
    U["Owner in Botswana"] --> V["Next.js on Vercel"]
    V --> A["Server API routes"]
    A --> W["OpenAI web search only"]
    A --> S["Supabase PostgreSQL"]
    W --> E["Cited evidence ledger"]
    E --> S
    S --> M["Deterministic probability models"]
    M --> D["Value, risk and decision gates"]
    D --> V
```

# Current-state scorecard

## What is already sound

- Supabase and OpenAI secrets remain in server-side environment variables.

- All application APIs require the owner identity.

- RLS is enabled and anon/authenticated privileges are revoked. This aligns with Supabase guidance to enable RLS on exposed tables and keep service-role or secret keys on the backend. [<u>Supabase RLS</u>](https://supabase.com/docs/guides/database/postgres/row-level-security), [<u>Securing data</u>](https://supabase.com/docs/guides/database/secure-data)

- Research runs are persisted, have explicit lifecycle states and can be retried.

- Structured OpenAI output is schema-validated and invalid URLs are rejected after generation.

- The Site clearly says that the bet tracker records decisions but does not place wagers.

- Manual settlement and error classification create the beginning of a learning loop.

## Stop-the-line findings

### 1. The UI promises controls the backend does not implement

The sidebar says "EV LCB gate" and "Protocol controls active," and the research desk contains a QUALIFIED state. The backend only calculates probability \* odds - 1 from a single point estimate. There is no lower confidence bound, no de-vigged market prior, no model calibration record and no multiple-selection control.

**Risk:** a visually authoritative interface can make an exploratory number look execution-ready.

**Required fix:** truthfully label all current outputs UNCALIBRATED / RESEARCH ONLY; block QUALIFIED until a server-side eligibility decision returns every required gate and its evidence.

### 2. Fixture identity is not strong enough for pre-match research

The form submits kickoff: null and allows competition to be omitted. Team names alone can refer to multiple past or future fixtures. The header and lineup mode are hard-coded rather than derived from the fixture.

**Risk:** the worker can research the wrong match, use post-match information or misclassify lineup timing.

**Required fix:** require a canonical internal fixture ID, competition, kickoff timestamp, venue and home/away identity before research starts. Attach any source-specific fixture IDs when available. Permit a manual fixture only after the owner confirms a disambiguation screen.

### 3. Numerical evidence is supplied by the language model

The research worker returns aggregate goals, xG, rates, corners and cards together with subjective confidence, reliability_score and data_quality values. The application does not bind each statistic to an exact provider row, match window, cutoff or xG definition. It also ignores the Responses API's structured source metadata and trusts model-returned URLs as the primary ledger. OpenAI exposes both inline url_citation annotations and the complete web_search_call.action.sources list; those objects should be stored directly. [<u>OpenAI web-search output and sources</u>](https://developers.openai.com/api/docs/guides/tools-web-search)

**Risk:** a well-formed response may still contain a fabricated, stale or definition-incompatible statistic.

**Required fix:** require live web search on every run, capture the API's own `url_citation` annotations and `web_search_call.action.sources`, and reject model-returned URLs that do not appear in that source ledger. Store each numeric fact with source, competition, fixture identity, sample window, home/away scope, definition, observed time and pre-kickoff cutoff. Use the language model for discovery, extraction, reconciliation and narrative, never as an uncited system of record. If a required number cannot be supported, store `null` and lower the evidence-completeness grade; do not guess.

### 4. The probability model is not fitted or calibrated

The current function averages goals and xG, combines the home attack with the away defence, clamps two goal rates and assumes independent Poisson scores. It does not estimate team attack/defence strengths, home advantage, league baseline, time decay, opponent strength or low-score dependence. It has no chronological backtest.

Dixon and Coles' foundational model treats team performance as dynamic and modifies a Poisson framework for football's data structure and low-score behaviour. Later work has also combined historical results with bookmaker information rather than treating the market as irrelevant. [<u>Dixon and Coles, 1997</u>](https://doi.org/10.1111/1467-9876.00065), [<u>Egidi et al., Bayesian odds-and-results model</u>](https://arxiv.org/abs/1802.08848)

**Risk:** displayed probabilities and fair odds have no measured reliability.

**Required fix:** treat the current output as a smoke-test baseline only. Fit a dynamic Dixon-Coles or validated bivariate model on chronological data, compare it with a no-vig market baseline, and calibrate by league and market family before use.

### 5. Quote verification is only a checkbox

The odds endpoint accepts a user-entered bookmaker name, hard-coded BW jurisdiction, optional URL and boolean is_verified. It does not require source type, exact provider fixture ID, outcome set, quote timestamp, currency, active/suspended status, settlement rule or legal executability. A point-EV record is created even for an unverified quote.

The Odds API's public bookmaker catalogue lists Betway under uk, not Botswana, and notes that public Pinnacle prices may be delayed. Those prices can be reference benchmarks but cannot be relabelled as Betway Botswana execution prices. [<u>The Odds API bookmaker catalogue</u>](https://the-odds-api.com/sports-odds-data/bookmaker-apis.html)

**Risk:** stale, mismatched or foreign-jurisdiction prices can create false value.

**Required fix:** replace the boolean with a validated quote state and a complete immutable provenance record. A Betway Botswana quote must originate from the exact betway.co.bw fixture/market or an authorized Botswana-specific feed.

### 6. Selecting a prediction pre-fills "fair odds" as if it were wager odds

The bet tracker copies model fair_odds into the decimal-odds field. Fair price is a model output, not the price actually offered or taken.

**Risk:** ledger, ROI and CLV become invalid, and the owner can record a price that never existed.

**Required fix:** never copy fair odds into an execution field. A bet must select a saved verified quote or require the actual taken price separately.

### 7. Research completion depends on someone viewing the page

The OpenAI task runs in background mode, but final retrieval and persistence happen inside the status GET route. Closing the Site can leave a completed provider response unprocessed. OpenAI supports signed response.completed webhooks specifically for background responses. [<u>OpenAI background mode</u>](https://developers.openai.com/api/docs/guides/background), [<u>OpenAI webhooks</u>](https://developers.openai.com/api/docs/guides/webhooks)

**Risk:** stuck runs, missed completion windows and inconsistent user experience.

**Required fix:** receive and verify the webhook, enqueue idempotent finalization, and retain polling only as a recovery path. Add a scheduled sweeper for stuck pending or running jobs. Supabase Cron can run SQL/functions or invoke an Edge Function, and queue visibility timeouts support safe retries. [<u>Supabase Cron</u>](https://supabase.com/docs/guides/cron), [<u>Supabase queued processing pattern</u>](https://supabase.com/docs/guides/ai/automatic-embeddings)

### 8. Research persistence is not atomic or idempotent

The persistence layer deletes outputs table by table, inserts new rows across several requests, then updates the run and fixture. A failure can leave partial data. Concurrent polling can race. A fixture-update error after the run is completed can cause the catch path to mark a populated run as failed.

**Risk:** duplicate, partial or contradictory records.

**Required fix:** use one Postgres function for an atomic finalize operation, unique constraints keyed by run and natural output identity, and an idempotency key tied to the provider response. Database functions are intended for data-intensive logic close to Postgres. [<u>Supabase database functions</u>](https://supabase.com/docs/guides/database/functions)

### 9. There is no enforced bankroll policy

The app accepts any positive stake up to P1,000,000 and does not store bankroll, minimum stake, stake increment, exposure, payout cap or decision mode. There is no fractional-Kelly calculation and no portfolio constraint.

**Risk:** the product can record or appear to endorse disproportionate risk.

**Required fix:** add a bankroll ledger, use conservative probability for sizing, cap early-lineup exposure at 0.25% and confirmed/final single exposure at 1.0%, and cap total card exposure at 3.0%. Never support all-in, loss chasing or borrowed funds. Betway Botswana itself warns that gambling can lose money and offers limits, time-outs and self-exclusion; Botswana users must be at least 21. [<u>Betway Botswana responsible-gambling guidance</u>](https://www.betway.co.bw/insider/the-2026-world-cup-a-guide-to-betting-for-botswanan-fans/)

### 10. Tests prove file shape more than behaviour

Most activity tests search source text with regular expressions. They do not execute authenticated routes, simulate database races, verify rollback, test webhook signatures, enforce quote freshness or run chronological model evaluation.

**Risk:** a route can contain the right words while the workflow is wrong.

**Required fix:** add unit, database integration, API contract, end-to-end, security-negative and model backtest suites.

# Target operating model

The target system should enforce this sequence:

1.  **Identity gate:** canonical fixture, competition, teams, kickoff, venue and timezone.

2.  **Web-evidence gate:** every current fact comes from a URL returned by that run's web-search ledger and is stored with retrieval time, cutoff, definition and extraction status.

3.  **Evidence gate:** research claims link to sources; official lineup and team-news state are explicit.

4.  **Model gate:** a versioned market-family model produces a calibrated distribution and uncertainty estimate.

5.  **Market gate:** a complete comparable benchmark is de-vigged with a predeclared method.

6.  **Quote gate:** an exact, fresh, active and executable quote matches fixture, market, selection, line, jurisdiction, currency and settlement.

7.  **Value gate:** conservative probability remains positive EV after uncertainty and the number of candidates searched.

8.  **Risk gate:** safe stake survives bankroll, minimum/increment, exposure and payout constraints.

9.  **Freeze:** the complete pre-bet decision snapshot becomes immutable.

10. **Audit:** result, closing quote, CLV, lineups, xG, key events and error classification are appended without rewriting the original decision.

No single checkbox should be able to bypass these gates.

# Service ownership and interfaces

## Next.js and Vercel

- Keep the user interface and authenticated server API routes in the existing Next.js App Router project.
- Browser code receives only safe public configuration. `OPENAI_API_KEY`, Supabase secret/service-role keys, webhook secrets and owner authorization data remain server-only and must never use a `NEXT_PUBLIC_` prefix.
- Use Vercel preview deployments for every pull request. Production deployment occurs only after type-check, lint, tests, migration checks and production build succeed.
- Research is a durable asynchronous job. The initial route creates the run and returns immediately; it must not hold a browser request open for the complete Deep Research execution.
- Prefer signed OpenAI completion webhooks plus an idempotent finalizer. If orchestration later moves to Vercel Workflows or Queues, preserve the same Supabase state machine and idempotency contract rather than creating a second truth source.
- Use Vercel runtime logs for sanitized operational events. Never log prompts containing private user notes, API keys, full webhook payload secrets or protected sportsbook information.
- Rollback must re-point to a previously verified deployment; schema changes must remain backward compatible until the old deployment can no longer be selected.

## Supabase

- Supabase is the durable source of truth for identity, evidence, research lifecycle, extracted claims, features, model versions, forecasts, quotes, decisions, bankroll, settlement and audits.
- Keep the secret/service-role key on server routes only. The frontend should not directly access the research/betting tables in Version 1.
- RLS stays enabled on every exposed table. Explicit grants and policies must match the owner-only design; server-only denial-by-default tables need negative access tests.
- New migrations are additive and reversible where possible. Never destroy the existing 5 fixtures or 4 research runs during the transition.
- Because new Supabase projects may not expose newly created public tables to the Data API automatically, every migration must test both grants and RLS; they are separate access layers.
- Use one atomic `finalize_research_run` database function for replacing/finalizing a run. Keep it in a non-exposed schema where appropriate, minimize `SECURITY DEFINER`, restrict execute privileges, validate owner/run state internally, and test it with the Database Advisors.
- Index all active foreign keys. Rewrite relevant RLS expressions to use `(select auth.uid())` where the advisor identifies per-row reevaluation.

## GitHub

- `main` represents deployable production. All implementation work goes through focused branches and pull requests.
- Continue PR #1 as the web-only research foundation. This master plan belongs on that branch so the implementation and its governing architecture are reviewed together.
- Required checks: dependency install from lockfile, formatting, ESLint, TypeScript, unit tests, database contract tests, integration tests, production build and secret scan.
- Protect `main` with required status checks when the repository plan supports it. Do not store deployment, OpenAI or Supabase secrets in the repository; use Vercel environment variables and GitHub Actions secrets only where CI genuinely requires them.
- Pin action versions and runtime/tool versions. Dependabot or an equivalent review flow may propose dependency updates, but security-sensitive upgrades require test evidence.

## OpenAI research worker

- Use the Responses API with `web_search` as the only enabled external football-information tool and require its use.
- Use a high search context and Botswana/Gaborone location context when supported, while still searching international primary sources.
- Request the full web-search source list and retain inline citation annotations.
- Structured output must validate against a versioned JSON schema. Unsupported fields are removed or set to `null`, never repaired by invention.
- Bind accepted URLs to the tool-owned source ledger. Canonicalize URLs carefully without collapsing different source pages into one claim.
- Record response ID, model, prompt version, schema version, timestamps, token/cost metadata, search queries and source count.
- Memory is not available to the standalone worker. Durable preferences are copied into a versioned server-side `research_policy`; changing the policy creates a new version.

# Required research output contract

Each fixture run must return or explicitly mark unavailable:

1. Canonical fixture identity: competition, season, home team, away team, venue, kickoff UTC and `Africa/Gaborone` display time.
2. Evidence timing: retrieval timestamp, source publication/update time where available, and a boolean proving the evidence existed before kickoff.
3. Team form: last 5 and last 10 with home/away splits, opponent strength context and sample match IDs/links.
4. Goal evidence: scored/conceded, xG/xGA only when attributable, shots, shots on target, big chances, clean sheets, BTTS and goal-total tendencies.
5. Market-specific evidence: corners require corner histories; cards require team discipline plus referee evidence; a goals model cannot manufacture corner or card probabilities.
6. H2H ledger: meetings since 2020, capped at the ten most recent relevant matches, with venue/context and a transparent low default weight.
7. Squad and lineup state: injuries, suspensions, expected/confirmed lineup, formation, rotation, travel/rest and the timestamp of the latest update.
8. Tactical assessment: style interaction, pressing, transitions, set pieces, aerial mismatch, defensive structure and plausible failure modes.
9. Source conflicts and missing data: list the disagreement, affected claims and chosen resolution or unresolved status.
10. Claim ledger: stable claim ID, normalized subject/predicate/value/unit, sample definition, extraction confidence, one or more source IDs and supporting context.
11. Research conclusion: evidence-based scenarios and model inputs, not an LLM-authored betting probability.

## Evidence grading

Evidence quality is deterministic and separate from prediction confidence:

- `A`: canonical identity confirmed, core numeric claims have direct sources and sample definitions, major team news cross-checked, and no unresolved critical conflict.
- `B`: identity confirmed and core claims sourced, but one non-critical category is incomplete or single-sourced.
- `C`: material gaps, ambiguous definitions or unresolved conflicts; research may be displayed but cannot qualify a decision.
- `F`: wrong/ambiguous fixture, post-kickoff leakage, no valid search ledger, unsupported URLs or insufficient evidence; run fails closed.

The model may describe why evidence is weak, but it does not choose its own grade. Server code computes the grade from completeness and provenance rules.

# Environment and secret plan

Names may be adjusted to the repository's existing conventions, but responsibilities must remain clear:

| Variable | Environment | Exposure |
|---|---|---|
| `OPENAI_API_KEY` | Vercel preview/production server | Secret; server only |
| `OPENAI_WEBHOOK_SECRET` | Vercel preview/production server | Secret; server only |
| `SUPABASE_URL` | Server; optionally browser only if direct safe client access is later enabled | Configuration |
| `SUPABASE_SECRET_KEY` or legacy service-role equivalent | Vercel server | Secret; never browser |
| Supabase publishable key | Browser only if an RLS-protected client flow is introduced | Public by design, still constrained by RLS/grants |
| `OWNER_EMAIL` or stable owner ID | Vercel server | Private configuration; do not use user-editable metadata for authorization |
| `RESEARCH_POLICY_VERSION` | Vercel server/build | Non-secret version identifier |
| `APP_TIMEZONE` | All environments | `Africa/Gaborone` |
| `APP_CURRENCY` | All environments | `BWP` |

Use separate preview and production values. Secret presence checks may report only present/missing; they must never echo secret contents.

# API and job-state plan

Minimum server routes:

| Route | Responsibility | Key controls |
|---|---|---|
| `POST /api/fixtures` | Create/confirm canonical fixture | owner auth, kickoff/competition required, idempotency key |
| `POST /api/research-runs` | Start research job | owner auth, fixture gate, one active compatible run |
| `GET /api/research-runs/:id` | Read state/result | owner auth, sanitized errors, no finalization side effect |
| `POST /api/webhooks/openai` | Receive completion | raw-body signature, event replay protection, quick acknowledgement |
| `POST /api/research-runs/:id/finalize` | Internal/recovery finalization | server-only, idempotent, atomic database function |
| `POST /api/quotes` | Save exact bookmaker quote | full market identity, jurisdiction, timestamp, source and outcome set |
| `POST /api/evaluations` | Compute probability/value/risk verdict | calibrated model only, server-derived gates, no client override |
| `POST /api/bets` | Log an owner decision | actual taken quote, classification, stake policy |
| `POST /api/settlements` | Propose/confirm settlement | stored rule version, append-only audit |

Research-run states: `PENDING -> RUNNING -> FINALIZING -> COMPLETED`, with terminal `FAILED` or `CANCELLED`. Retries create events and increment attempts; they do not create duplicate output sets.

# Phased implementation roadmap

## Phase 0 - Product truth and safety freeze (1-2 days)

**Goal:** prevent the prototype from overstating certainty while deeper work begins.

**Actions:**

- Replace "Protocol controls active" with "Prototype controls - calibration pending."

- Remove QUALIFIED; use RESEARCH ONLY, UNAVAILABLE and NO BET until the server eligibility engine exists.

- Remove grade A/B/C assignment derived from language-model confidence.

- Rename fair odds to uncalibrated model reference price everywhere.

- Clear the wager-odds field when a prediction is selected; only a saved quote can populate it.

- Require competition and kickoff before starting a run; show a fixture-confirmation screen.

- Derive date, timezone and lineup mode from the fixture instead of hard-coding them.

- Add a permanent risk statement and bankroll-limit shortcut.

**Acceptance tests:**

- No UI or API calls any uncalibrated prediction "qualified," "value" or "approved."

- A bet can never inherit a model fair price as the taken bookmaker price.

- Research cannot start with an ambiguous fixture or missing kickoff.

## Phase 1 - Reliable jobs, atomic persistence and operational safety (3-5 days)

**Goal:** make every run complete correctly without an open browser.

**Actions:**

- Add /api/webhooks/openai, verify the raw-body signature with OPENAI_WEBHOOK_SECRET, and accept duplicate events safely.

- Add a research_run_events table with provider event ID, transition, attempt, latency, token/cost metadata and sanitized error category.

- Introduce retry_count, next_attempt_at, last_heartbeat_at, finalization_key and failure_class on research runs.

- Implement one finalize_research_run(...) Postgres function that validates state, replaces run outputs and marks completion in a single transaction.

- Add a scheduled sweeper for stale jobs and exponential retry with a maximum attempt count.

- Separate research_model, prompt_version, response_schema_version and probability_model_version; stop overloading model_version.

- Add idempotency keys to fixture creation, quote capture and bet logging.

- Add seven covering indexes identified by the live Supabase advisor: fixture IDs on `h2h_statistics`, `research_sources`, `team_news`, `team_statistics` and `value_results`, plus `messages.sender_id` and `thread_summaries.summarized_by`.

- Add request rate limits, same-origin checks for browser writes, structured request IDs, CSP/security headers and sanitized public errors.

- Keep the current deny-all public RLS posture. The live "RLS enabled, no policy" notices are informational because public roles are revoked. If the app becomes multi-user, add owner_id plus tested RLS policies before sharing access.

**Acceptance tests:**

- Start research, close the browser, and observe a terminal database state.

- Replay the same webhook three times and create exactly one output set.

- Force failure after the third output table and confirm the transaction leaves no partial replacement.

- Race two finalizers and confirm one consistent result.

- Run Supabase Security and Performance Advisors with no unreviewed warning.

## Phase 2 - Canonical web evidence and claim-level provenance (1-2 weeks)

**Goal:** make every model input reproducible and pre-kickoff safe.

**Actions:**

- Run a web-coverage spike across EPL, UEFA, South African Betway Premiership, Saudi Pro League and one lower-league/cup fixture. Measure whether public pages provide fixture identity, historical results, home/away statistics, lineups, injuries, cards, corners, referee data and clearly defined xG.

- Create canonical `competitions`, `seasons`, `teams`, `team_aliases`, `fixtures`, `source_domains` and `source_entity_map` tables.

- Store immutable `web_search_calls` and `web_source_snapshots` with response ID, search query, source URL, canonical URL, title, domain, retrieval timestamp, publication/update timestamp when available, HTTP status when available, content hash, access notes and pre-kickoff status.

- Normalize supported match facts into `matches`, `team_match_statistics`, `lineups`, `player_availability`, `match_events` and `referee_assignments`, while retaining a foreign key to the exact extracted claim and source snapshot.

- Represent last-5, last-10, season, home and away windows as derived feature sets with cutoff timestamps and sample IDs; do not store one unlabeled aggregate per team.

- Replace aggregate H2H with a meeting ledger from 2020 onward, capped at the most recent ten, including venue, managers, lineups, cards/penalties and a transparent relevance score.

- Store the xG publisher/model and definition; never combine incompatible xG models. If xG is unavailable, keep it `null` and use a documented lower-information model path rather than manufacturing a fallback value.

- Capture OpenAI `url_citation` annotations and `web_search_call.action.sources` directly. Add `research_claims` and `claim_sources` so every consequential statement and numerical input can be traced.

- Calculate source tier and data-quality rules deterministically; do not accept model-written reliability numbers as authority.

**Web-only retrieval contract:**

- `web_search` is the research worker's only external football-information tool and must be required for every research run.

- Engine policy defines required investigation categories: opponent-adjusted recent form, home/away splits, H2H since 2020 capped at ten relevant meetings, xG/xGA where attributable, goals, shots, big chances, corners, cards, referee, injuries, suspensions, expected/confirmed lineups, tactical matchups, market context and Betway Botswana execution constraints.

- Policy text and remembered preferences never count as fixture evidence. Only live retrieved sources may support current claims.

- URLs contained only in model-generated JSON are untrusted. A URL becomes eligible only if it matches the API-owned search/citation ledger after canonicalization.

- At least two independent sources should support material team-news or statistical claims when feasible. Conflicts are stored and surfaced; they are not averaged away silently.

- Official competition, club, federation or league pages are preferred for identity, schedules, lineups, disciplinary events and results. Reputable statistical publishers may support performance metrics, but the publisher's xG definition must remain attached.

- Search result snippets alone are not numerical evidence. The source page must be opened/read sufficiently to support the claim, and the extracted context must be retained.

- Robots, authentication, paywalls and access restrictions must be respected. The engine must not bypass controls, request sportsbook credentials, or scrape protected Betway account pages.

- Betway Botswana quotes remain manual verified capture unless an authorized Botswana-specific public source is found. UK, ZA and unknown-jurisdiction prices are `REFERENCE_ONLY`, never relabelled as Botswana execution prices.

- A future licensed provider can be evaluated only through a documented architecture change. It may supplement the web layer after approval but cannot silently become a fallback in Version 1.

**Acceptance tests:**

- Every numeric model input links to a web source snapshot, claim, match/sample IDs, definition and pre-kickoff cutoff.

- A fixture can be re-derived from stored evidence snapshots and extracted claims and produce the same feature hash.

- Mismatched team aliases, duplicate fixtures and incompatible xG definitions fail validation.

- A generated narrative with a URL not present in the retrieved/cited source ledger is marked unsupported.

## Phase 3 - Model V1 in chronological shadow mode (2-3 weeks)

**Goal:** produce measured probabilities before any execution recommendation.

Start narrow: one league and connected full-time goal markets (1X2, O/U 2.5, BTTS). Do not start with corners, cards or accumulators.

**Actions:**

- Fit a time-decayed Dixon-Coles baseline with league goal rates, team attack/defence strengths, home advantage and low-score correction.

- Add opponent adjustment, promotion/relegation handling and shrinkage for sparse teams.

- Generate 1X2, totals and BTTS from one coherent score distribution.

- Add a complete exact-market benchmark, remove margin using predeclared proportional and power methods, and retain sensitivity. Consider Shin only after implementation and validation.

- Compare three candidates chronologically: market-only baseline, independent statistical model and a predeclared market-anchored blend.

- Use rolling-origin evaluation; all features and odds must have timestamps before kickoff. No random train/test split.

- Track Brier score, log loss, calibration intercept/slope, reliability diagrams and performance by probability band. Proper scoring rules measure more than accuracy, and reliability diagrams are required to inspect calibration directly. [<u>Scikit-learn calibration guidance</u>](https://scikit-learn.org/stable/modules/calibration.html)

- Estimate uncertainty using bootstrap, posterior draws or a documented equivalent. Store base probability, standard error and conservative probability.

- Control searched-candidate inflation with a predeclared family-wise method; store the number of candidates tested.

- Create a model registry containing training cutoff, data version, feature version, code commit, hyperparameters, calibration method and metrics.

- Require at least 200 chronological out-of-sample forecasts for a market-family calibration record before that family can leave shadow mode; set stricter thresholds after observing variance and league coverage.

**Acceptance tests:**

- Probability mass is complete and connected markets are internally coherent.

- Re-running a registered model on the same snapshot produces the same forecast hash.

- No training feature or closing price occurs after the prediction cutoff.

- Calibration is reported against the no-vig market baseline, not only against the current model.

- The system remains RESEARCH ONLY if the exact model/league/market calibration record is absent or stale.

## Phase 4 - Executable quote, conservative value and bankroll engine (1-2 weeks)

**Goal:** turn a calibrated forecast into a decision only when the actual price is usable.

**Actions:**

- Replace bookmaker_odds with normalized quotes and quote_outcomes. Require bookmaker, jurisdiction, source type, source URL, provider fixture ID, market, selection, line, full outcome set, decimal odds, currency, observed time, provider update time, active status, settlement rule ID, user-executable flag and account-region confirmation where relevant.

- Define quote states: VERIFIED_BETWAY_BW, VERIFIED_OTHER_EXECUTABLE, REFERENCE_ONLY, STALE, SUSPENDED, MISMATCHED and UNAVAILABLE.

- Enforce freshness by time to kickoff; never let a post-kickoff or future-dated quote qualify.

- Create a server-only evaluate_candidate function that derives market probability, model probability, uncertainty adjustment, selection-count adjustment, conservative EV and verdict.

- Require strictly positive conservative EV; do not qualify a midpoint edge that disappears under uncertainty.

- Add bankroll_accounts, bankroll_transactions, stake_rules and portfolio_exposures.

- Size from conservative probability with small fractional Kelly and hard caps: 0.25% early-lineup, 1.0% confirmed/final single and 3.0% total card. Round down to the bookmaker increment and return NO BET below minimum stake.

- Keep manual bet logging, but classify records as QUALIFIED, OFF_PROTOCOL or OBSERVATION. Only qualified decisions contribute to strategy performance; all actual cash movements still contribute to bankroll P&L.

- Freeze decision_snapshots linking fixture, research run, data version, model forecast, calibration record, quote, value evaluation, lineup mode, stake decision and invalidation condition.

- Keep accumulators disabled. Enable them only after every leg qualifies and a validated positive-semidefinite correlation model exists.

**Acceptance tests:**

- A UK, ZA or unknown Betway quote cannot become VERIFIED_BETWAY_BW.

- Missing settlement, line, timestamp, currency, outcome set or source makes a quote non-executable.

- A stale quote automatically expires without user action.

- A positive midpoint EV with non-positive conservative EV returns NO BET.

- Stake limits cannot be overridden through the client request.

## Phase 5 - Settlement, CLV, learning and performance (1-2 weeks)

**Goal:** measure process quality without judging the model from one win or loss.

**Actions:**

- Capture final score, status, extra-time treatment, lineups, substitutions, cards, penalties and attributable xG through a new post-match web-evidence run; prefer official sources for settlement facts and preserve the exact source ledger.

- Add a settlement-rule version and automated settlement proposal; require manual confirmation for ambiguous markets.

- Make the pre-bet snapshot immutable. Corrections become append-only audit events with actor, reason and timestamp.

- Capture a de-vigged closing benchmark and compute CLV only when the exact market/line is comparable.

- Expand error classification to allow multiple contributing causes with severity and evidence: data, identity, team news, lineup, model, tactics, execution, settlement, correlation and normal variance.

- Show performance by model version, league, market family, lineup mode, quote source and qualification state.

- Report sample size, turnover, net P&L, ROI, CLV, Brier score, log loss, calibration plot, maximum drawdown and confidence intervals. Keep hit rate as a descriptive metric; it is not comparable across odds levels.

- Add a bankroll chart and responsible-gambling controls: session budget, daily/weekly loss limits, cool-off state and self-exclusion reminder.

**Acceptance tests:**

- A settled result cannot rewrite the original probability, price or reasoning.

- Voids/pushes follow the stored settlement rule and do not distort win rate.

- Performance can reproduce every aggregate from immutable ledger rows.

- Every dashboard statistic shows sample size and model/version filters.

## Phase 6 - Testing, CI and observability (continuous; hard gate before expansion)

**Goal:** make regressions visible before deployment.

**Actions:**

- **Unit tests:** score-distribution mass, market complements, de-vig methods, EV, uncertainty, staking, settlement and quote freshness.

- **Property tests:** probabilities remain finite and sum correctly; stake never exceeds caps; increasing odds cannot reduce EV holding probability constant.

- **Database tests:** migrations, constraints, RLS/grants, atomic finalization, unique identities and rollback.

- **API tests:** authentication, validation, idempotency, webhook signature/replay, rate limits and sanitized failures.

- **End-to-end tests:** create fixture, run mocked research, finalize, ingest quote, evaluate, freeze decision, log and settle.

- **Model tests:** leakage checks, rolling backtest, reproducibility, baseline comparison, calibration drift and minimum sample gates.

- **Security tests:** secret scanning, dependency review, malicious URL/input cases and negative owner-access tests.

- Add GitHub CI that runs type-check, lint, unit/integration tests, migration checks and a production build before deployment.

- Add an operations dashboard with job age, success/failure rate, provider latency, OpenAI token/cost usage, data freshness, stale quotes, webhook failures and model drift.

- Define service objectives: no lost runs, idempotent finalization, 100% traceable numerical inputs and no qualified decision without all gates.

# Recommended database domains

## Identity and raw web data

competitions, seasons, teams, team_aliases, fixtures, source_domains, source_entity_map, web_search_calls, web_source_snapshots, matches, team_match_statistics, lineups, player_availability, match_events, referees.

## Research and evidence

research_runs, research_run_events, research_claims, sources, claim_sources, feature_sets, h2h_meetings, tactical_assessments.

## Modelling and validation

model_versions, model_training_runs, forecasts, forecast_outcomes, calibration_runs, backtest_runs, backtest_predictions.

## Market and decisions

bookmakers, settlement_rules, quotes, quote_outcomes, market_benchmarks, value_evaluations, decision_snapshots.

## Bankroll and audit

bankroll_accounts, bankroll_transactions, stake_rules, bets, bet_settlements, closing_quotes, post_match_audits, audit_events.

Every domain row should carry created_at; evidence, forecasts and quotes also need an explicit observed_at or as_of timestamp. Use foreign keys and covering indexes for every frequent relationship. Prefer append-only history for forecasts, quotes, decisions and audits.

# Prioritized engineering backlog

## P0 - must complete before trusting any recommendation

1.  P0-01 Truthful prototype labels; remove current qualification and grade claims.

2.  P0-02 Canonical fixture and kickoff gate.

3.  P0-03 Prevent fair odds from populating actual wager odds.

4.  P0-04 Signed OpenAI webhook and idempotent finalizer.

5.  P0-05 Atomic Postgres finalize function and output uniqueness.

6.  P0-06 Complete quote-provenance schema; verification state machine.

7.  P0-07 Bankroll and exposure caps; no client override.

8.  P0-08 Behavioural tests for the complete owner workflow.

## P1 - required for a valid model

1.  P1-01 Web-source coverage and evidence-completeness spike.

2.  P1-02 Canonical sports entities and immutable web-evidence snapshot ingestion.

3.  P1-03 Claim-level source ledger using OpenAI source metadata.

4.  P1-04 Derived, versioned feature sets with pre-kickoff cutoff.

5.  P1-05 Dixon-Coles V1 and no-vig market baseline.

6.  P1-06 Rolling backtest, calibration, model registry and shadow mode.

7.  P1-07 Conservative probability/EV and candidate-count control.

8.  P1-08 Immutable decision snapshot.

## P2 - learning, expansion and polish

1.  P2-01 Automated settlement proposal and closing-price capture.

2.  P2-02 CLV, calibration, drawdown and versioned performance dashboard.

3.  P2-03 Independent corners model after data/calibration gate.

4.  P2-04 Independent cards model with referee and lineup requirements.

5.  P2-05 Correlation-aware accumulator research; keep disabled until validated.

6.  P2-06 Accessibility, mobile UX, exports and notification controls.

# Eight-week build sequence

- **Week 1:** Phase 0 truth changes; webhook; atomic persistence; indexes; behavioural test harness.

- **Week 2:** web-source coverage spike; canonical identities; evidence snapshot schema; fixture import.

- **Week 3:** normalized matches/stats/lineups; claim/source ledger; deterministic research quality.

- **Week 4:** versioned feature pipeline and chronological dataset builder.

- **Week 5:** Dixon-Coles baseline, market baseline and model registry.

- **Week 6:** rolling backtest, calibration, uncertainty and shadow-mode dashboard.

- **Week 7:** quote state machine, conservative EV, bankroll and immutable decisions.

- **Week 8:** settlement/CLV/performance, security hardening, CI and production-readiness review.

This schedule assumes one developer and a narrow first league/market scope. Broad league coverage, cards, corners and accumulators should be treated as later releases rather than compressed into the first eight weeks.

# Definition of "fully functional"

The engine is ready to support real decisions only when all of the following are true:

- Research completes without an open browser and survives webhook retries.

- Every numeric feature is reproducible from cited web evidence retrieved and stored before kickoff.

- Every consequential narrative claim has attributable source evidence.

- The exact model version is chronologically calibrated for the league and market family.

- The probability distribution is coherent across connected markets.

- The execution quote is fresh, exact, jurisdiction-correct and settlement-aware.

- Conservative EV remains strictly positive after uncertainty and selection control.

- Stake sizing obeys bankroll, increment, payout and portfolio limits.

- The complete decision is frozen before kickoff.

- Settlement, CLV, calibration and P&L are reproducible from append-only records.

- CI covers migrations, APIs, security, modelling and the end-to-end lifecycle.

- The interface never displays a stronger status than the server-side evidence supports.

# Limitations and open decisions

- No public Betway Botswana odds API was verified. That is an access gap, not proof that one cannot exist. Any future provider must demonstrate Botswana-specific provenance before its quote is executable.

- Public web coverage will be uneven across competitions and markets. Missing xG, lineups, cards, corners, injuries or referee data must remain missing, lower the evidence grade and may force `NO BET`; the system must never replace a missing observation with invented precision.

- Web pages can change or disappear. Storing the search ledger, extraction context, timestamps and content hashes is mandatory for auditability; full-page storage must respect copyright, robots and terms.

- The web-only design improves independence from paid data APIs but does not automatically produce training-grade historical datasets. A calibrated model may remain in shadow mode until enough pre-kickoff, consistently defined observations have accumulated.

- Calibration thresholds depend on league, market and sample size. The proposed 200-out-of-sample minimum is a conservative release gate, not a universal statistical guarantee.

- Published model returns do not transfer automatically to current Botswana execution prices. The system must beat its own chronological, vig-aware benchmark after costs and uncertainty.

- A strong process cannot guarantee profit. Gambling remains risky; responsible limits are a core product requirement, not a footer.

# Claim-to-source ledger

- **OpenAI background processing and polling:** OpenAI, "Background mode," accessed 1 September 2026, [<u>https://developers.openai.com/api/docs/guides/background</u>](https://developers.openai.com/api/docs/guides/background)

- **Signed completion events:** OpenAI, "Webhooks," accessed 1 September 2026, [<u>https://developers.openai.com/api/docs/guides/webhooks</u>](https://developers.openai.com/api/docs/guides/webhooks)

- **Web-search citations and complete sources field:** OpenAI, "Web search," accessed 1 September 2026, [<u>https://developers.openai.com/api/docs/guides/tools-web-search</u>](https://developers.openai.com/api/docs/guides/tools-web-search)

- **RLS and server-only secret keys:** Supabase, "Row Level Security" and "Securing your data," accessed 1 September 2026, [<u>https://supabase.com/docs/guides/database/postgres/row-level-security</u>](https://supabase.com/docs/guides/database/postgres/row-level-security) and [<u>https://supabase.com/docs/guides/database/secure-data</u>](https://supabase.com/docs/guides/database/secure-data)

- **Database functions:** Supabase, "Database Functions," accessed 1 September 2026, [<u>https://supabase.com/docs/guides/database/functions</u>](https://supabase.com/docs/guides/database/functions)

- **Durable scheduled/queued processing:** Supabase, "Cron" and "Automatic embeddings," accessed 1 September 2026, [<u>https://supabase.com/docs/guides/cron</u>](https://supabase.com/docs/guides/cron) and [<u>https://supabase.com/docs/guides/ai/automatic-embeddings</u>](https://supabase.com/docs/guides/ai/automatic-embeddings)

- **Supabase Data API exposure change:** Supabase, "Tables not exposed to Data and GraphQL API automatically," 28 April 2026, [<u>https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically</u>](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)

- **Live database advisor findings:** Supabase Security and Performance Advisors for project `biouuqvuqznvlioqvite`, checked 1 September 2026. Findings: informational no-policy RLS notices, seven unindexed foreign keys, and performance warnings for per-row `auth.*` reevaluation in several owner/chat policies; no critical security finding returned.

- **Vercel Next.js and durable work:** Vercel, "Next.js on Vercel" and "Vercel Workflows," accessed 1 September 2026, [<u>https://vercel.com/docs/frameworks/full-stack/nextjs</u>](https://vercel.com/docs/frameworks/full-stack/nextjs) and [<u>https://vercel.com/docs/workflows</u>](https://vercel.com/docs/workflows)

- **Vercel function duration and logs:** Vercel, "Configuring Maximum Duration for Vercel Functions" and "Runtime Logs," accessed 1 September 2026, [<u>https://vercel.com/docs/functions/configuring-functions/duration</u>](https://vercel.com/docs/functions/configuring-functions/duration) and [<u>https://vercel.com/docs/logs/runtime</u>](https://vercel.com/docs/logs/runtime)

- **GitHub branch protection and secrets:** GitHub, "Managing a branch protection rule" and "Using secrets in GitHub Actions," accessed 1 September 2026, [<u>https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule</u>](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule) and [<u>https://docs.github.com/actions/security-guides/using-secrets-in-github-actions</u>](https://docs.github.com/actions/security-guides/using-secrets-in-github-actions)

- **Dynamic football score modelling:** Dixon, M. J. and Coles, S. G. (1997), "Modelling Association Football Scores and Inefficiencies in the Football Betting Market," [<u>https://doi.org/10.1111/1467-9876.00065</u>](https://doi.org/10.1111/1467-9876.00065)

- **Combining historical results and bookmaker information:** Egidi, Pauli and Torelli (2018), "Combining historical data and bookmakers' odds in modelling football scores," [<u>https://arxiv.org/abs/1802.08848</u>](https://arxiv.org/abs/1802.08848)

- **Calibration metrics and reliability diagrams:** scikit-learn developers, "Probability calibration," accessed 1 September 2026, [<u>https://scikit-learn.org/stable/modules/calibration.html</u>](https://scikit-learn.org/stable/modules/calibration.html)

- **Odds-feed jurisdiction, history and pricing:** The Odds API, bookmaker catalogue, V4 documentation and pricing, accessed 1 September 2026, [<u>https://the-odds-api.com/sports-odds-data/bookmaker-apis.html</u>](https://the-odds-api.com/sports-odds-data/bookmaker-apis.html), [<u>https://the-odds-api.com/liveapi/guides/v4/</u>](https://the-odds-api.com/liveapi/guides/v4/), [<u>https://the-odds-api.com/</u>](https://the-odds-api.com/)

- **Botswana responsibility and age context:** Betway Botswana, "The 2026 World Cup: A Guide to Betting for Botswanan Fans," 18 May 2026, [<u>https://www.betway.co.bw/insider/the-2026-world-cup-a-guide-to-betting-for-botswanan-fans/</u>](https://www.betway.co.bw/insider/the-2026-world-cup-a-guide-to-betting-for-botswanan-fans/)

# Research stop note

Research covered the connected GitHub repository and open web-only PR, the linked Vercel project, live Supabase project/tables/advisors, official OpenAI, Supabase, Vercel and GitHub documentation, Betway Botswana material, odds-jurisdiction constraints and primary football-modelling research. Follow-up searches resolved the material gaps around browser-independent completion, source metadata, durable jobs, database access layers, deployment controls and calibration. Additional general sources were unlikely to change the roadmap before the planned fixture-level web-coverage spike, so the research stopped at that decision boundary.
