import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const routeSource = await readFile(
  new URL("../app/api/research-runs/route.ts", import.meta.url),
  "utf8",
);
const pageSource = await readFile(
  new URL("../app/page.tsx", import.meta.url),
  "utf8",
);

test("research-runs API is owner-only and validates its fixture", () => {
  assert.match(routeSource, /getChatGPTUser/);
  assert.match(routeSource, /OWNER_EMAIL/);
  assert.match(routeSource, /fixture_id:\s*z\.string\(\)\.uuid\(\)/);
  assert.match(routeSource, /\.from\("fixtures"\)/);
  assert.match(routeSource, /Fixture not found/);
});

test("research-runs API reuses active work before creating a pending run", () => {
  assert.match(routeSource, /\["pending",\s*"running"\]/);
  assert.match(routeSource, /created:\s*false/);
  assert.match(routeSource, /research_status:\s*"pending"/);
  assert.match(routeSource, /model_version:\s*"v0\.1-queue"/);
});

test("Deep research creates and tracks the run from the dashboard", () => {
  assert.match(pageSource, /fetch\("\/api\/research-runs",\s*\{/);
  assert.match(pageSource, /fixture_id:\s*result\.fixture\.id/);
  assert.match(pageSource, /Research run queued/);
  assert.match(pageSource, /run-status-/);
  assert.match(pageSource, /window\.setInterval/);
});
