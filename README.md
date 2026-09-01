# Football Research Engine

An evidence-first personal football research and value workspace running on
Next.js, Vercel, Supabase and OpenAI web search.

## Supabase setup

1. Run `supabase/schema.sql` in the selected Supabase project's SQL editor.
2. Configure these hosted Site environment values:

   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
   - `OWNER_EMAIL`
   - `OPENAI_API_KEY`

   Optional: set `OPENAI_MODEL` to override the background research model
   (`gpt-5.6` by default).

3. Redeploy the saved Site version after changing hosted environment values.

The secret key is imported only by `lib/supabase.ts` from server-side route
handlers. The browser calls `/api/fixtures` and never receives the key. The
schema enables RLS and removes `anon` and `authenticated` access to the
research tables; owner-only API routes use the server credential.

## Research worker

`POST /api/research-runs/:id/process` starts a stored OpenAI Responses API job
with public web search in background mode. `GET /api/research-runs/:id` polls
that job and, when complete, validates its strict structured output before
saving the sources, team statistics, team news, H2H record and deterministic
model predictions to Supabase.

### Web-only deep-research policy

The research worker has one external football-information retrieval capability:
OpenAI web search. It does not call a football-data API or use an unstated API
fallback. Web search is required for every run and is configured with Botswana
location/timezone context and a high search context budget.

Durable project preferences and methodology are encoded in the server-side
research prompt as **engine policy**. They may tell the worker what to research
(for example home/away form, xG/xGA, H2H, lineups, injuries, corners, cards and
Betway Botswana execution context), but they are never factual evidence about a
specific fixture. Fixture/team facts must come from pages retrieved during the
current web-search run. Missing facts remain `null`.

The worker requests `web_search_call.action.sources` from the Responses API.

### Fixture identity and claim provenance v4

Every research run resolves canonical teams, competition, kickoff and venue before
probability generation. Ambiguous or missing fixture identity is saved for review
and fails closed without predictions.

Material facts are stored as atomic rows in `research_claims`. A supported claim
must reference a `research_sources` row whose HTTPS URL survived the current
Responses API web-search ledger validation. Uncited metrics are set to `null`;
conflicting evidence is recorded without treating a number as settled fact. The
Evidence tab exposes the claim key, sample definition and exact supporting page.

`GET /api/health` performs a safe read-only Supabase connection check and reports
whether the OpenAI worker is configured. It returns statuses only and never returns
secret values.

The worker requests `web_search_call.action.sources` from the Responses API.
After completion, the backend builds a source allowlist from those returned web
search results. A URL written into the structured model response is persisted
only when it matches a URL from that API source ledger. A completed response
with no verifiable web-search sources, or no matching cited source, fails rather
than silently accepting model memory or invented provenance.

The web-only mode deliberately accepts lower coverage instead of fabricated
precision. If public pages do not expose a compatible xG definition, lineup,
card/corner sample, injury status or Botswana-specific bookmaker quote, the
engine records that evidence as unavailable. Prices from another Betway
jurisdiction cannot be relabelled as Betway Botswana prices.

The current probability layer is an evidence-conditioned Poisson baseline. It
withholds predictions when comparable attacking or defensive evidence is
missing, and its fair prices are always shown as reference values. Nothing is
treated as an executable bookmaker quote until an independently verified odds
record is available.

For an existing database, apply
`supabase/migrations/20260901_research_worker_lifecycle_v2.sql` before deploying
this worker version. New databases can use `supabase/schema.sql` directly.

The connected activity workflows are:

- `/api/odds` for manual bookmaker quote provenance and persisted point-EV
  comparisons
- `/api/bets` for a personal bet ledger (it never places bookmaker wagers)
- `/api/bets/:id` for settlement and post-match error classification
- `/api/performance` for settled-ledger ROI, win rate and market summaries

Existing databases should also apply
`supabase/migrations/20260901_activity_workflows_v3.sql` for quote verification
and post-match audit fields.

## Prerequisites

- Node.js `>=22.13.0`
- Linux with `flock`, `curl`, and GNU `timeout`

## Sites Lifecycle

The Sites lifecycle CLI runs the locked dependency install before returning this checkout. Edit the source under `app/`, then checkpoint when a coherent milestone is ready to inspect or share. The remote Sites builder runs `npm run build` against the pushed commit. Do not repeat install or build as a normal pre-checkpoint step.

This starter does not use `wrangler.jsonc`.

`install:ci` is intentionally a single, non-retrying `npm ci`. It refuses a concurrent install for the same project, consumes a matching image-seeded npm cache with `--prefer-offline` while retaining registry fallback for a missing cache object, otherwise downloads and verifies the complete vinext tarball recorded in `package-lock.json`, limits npm to one socket, and terminates a stalled install. `build` applies a short timeout. These helpers target Linux and use GNU `timeout`; they are not native macOS scripts.

Scripts that need writable project-scoped home, npm, XDG, and temporary paths use `scripts/sites-env.sh`. The `dev` and `start` scripts honor the caller's runtime environment and keep Wrangler logs inside the checkout. The generated `.sites-runtime/` directory is disposable and ignored by Git.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

OpenAI workspace sites can read the current user's email from
`oai-authenticated-user-email`.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with
  `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper
  module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can
  prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned
  `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Diagnostic Commands

- `npm run install:ci`: perform the one bounded lockfile install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: start the built Vinext application
- `npm test`: build and verify the rendered development-preview metadata
- `npm run db:generate`: generate Drizzle migrations after schema changes

Use build commands for targeted diagnosis after a remote failure, not as part of the normal checkpoint path.

The timeout defaults can be overridden for a controlled canary with `SITES_INSTALL_TIMEOUT`, `SITES_INSTALL_KILL_AFTER`, `SITES_BUILD_TIMEOUT`, and `SITES_BUILD_KILL_AFTER`. A timeout fails the command; the helpers never retry an unchanged install or build.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)


Existing databases must also apply
`supabase/migrations/20260901_claim_provenance_fixture_identity_v4.sql`.
