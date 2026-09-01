import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const queueRouteSource = await readFile(
  new URL("../app/api/research-runs/route.ts", import.meta.url),
  "utf8",
);
const processRouteSource = await readFile(
  new URL("../app/api/research-runs/[id]/process/route.ts", import.meta.url),
  "utf8",
);
const statusRouteSource = await readFile(
  new URL("../app/api/research-runs/[id]/route.ts", import.meta.url),
  "utf8",
);
const persistenceSource = await readFile(
  new URL("../lib/research/persistence.ts", import.meta.url),
  "utf8",
);
const openaiSource = await readFile(
  new URL("../lib/research/openai.ts", import.meta.url),
  "utf8",
);
const promptSource = await readFile(
  new URL("../lib/research/prompt.ts", import.meta.url),
  "utf8",
);
const pageSource = await readFile(
  new URL("../app/page.tsx", import.meta.url),
  "utf8",
);

test("research-runs API is owner-only and validates its fixture", () => {
  assert.match(queueRouteSource, /authorizeOwner/);
  assert.match(queueRouteSource, /fixture_id:\s*z\.string\(\)\.uuid\(\)/);
  assert.match(queueRouteSource, /\.from\("fixtures"\)/);
  assert.match(queueRouteSource, /Fixture not found/);
});

test("research-runs API reuses active work and recovers an insert race", () => {
  assert.match(queueRouteSource, /\["pending",\s*"running"\]/);
  assert.match(queueRouteSource, /created:\s*false/);
  assert.match(queueRouteSource, /research_status:\s*"pending"/);
  assert.match(queueRouteSource, /error\.code === "23505"/);
});

test("worker starts a stored OpenAI background response", () => {
  assert.match(processRouteSource, /startBackgroundResearch/);
  assert.match(processRouteSource, /provider_response_id/);
  assert.match(processRouteSource, /research_status:\s*"running"/);
  assert.match(processRouteSource, /OPENAI_NOT_CONFIGURED/);
});

test("research worker is web-only and validates its evidence ledger", () => {
  assert.match(openaiSource, /type:\s*"web_search"/);
  assert.match(openaiSource, /external_web_access:\s*true/);
  assert.match(openaiSource, /tool_choice:\s*"required"/);
  assert.match(openaiSource, /web_search_call\.action\.sources/);
  assert.match(openaiSource, /retrieval_policy:\s*"public_web_only"/);
  assert.match(openaiSource, /collectWebSearchSourceUrls/);
  assert.match(openaiSource, /retrievedWebUrls\.has\(url\)/);
  assert.match(promptSource, /WEB-ONLY EVIDENCE CONTRACT/);
  assert.match(promptSource, /Do not use unstated model memory/);
  assert.match(promptSource, /Betway Botswana/);
  assert.match(promptSource, /latest ten relevant meetings/);
});

test("status polling persists terminal structured outputs", () => {
  assert.match(statusRouteSource, /retrieveBackgroundResearch/);
  assert.match(statusRouteSource, /providerResponse\.status === "completed"/);
  assert.match(statusRouteSource, /persistCompletedResearch/);
  for (const table of [
    "research_sources",
    "team_statistics",
    "team_news",
    "h2h_statistics",
    "predictions",
  ]) {
    assert.match(persistenceSource, new RegExp(`"${table}"`));
  }
});

test("dashboard starts and polls the owner-only worker", () => {
  assert.match(pageSource, /fetch\("\/api\/research-runs",\s*\{/);
  assert.match(pageSource, /\/api\/research-runs\/\$\{runId\}\/process/);
  assert.match(pageSource, /\/api\/research-runs\/\$\{runId\}/);
  assert.match(pageSource, /window\.setInterval/);
  assert.match(pageSource, /Deep research started/);
  assert.doesNotMatch(pageSource, /14 example sources/);
  assert.match(pageSource, /const initialMarkets:\s*MarketRow\[\]\s*=\s*\[\]/);
  assert.match(pageSource, /quote:\s*"Reference only"/);
});
