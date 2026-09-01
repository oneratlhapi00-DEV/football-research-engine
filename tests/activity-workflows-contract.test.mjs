import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const files = await Promise.all(
  [
    "../app/api/odds/route.ts",
    "../app/api/bets/route.ts",
    "../app/api/bets/[id]/route.ts",
    "../app/api/performance/route.ts",
    "../components/workspace/activity-panels.tsx",
    "../app/page.tsx",
  ].map((path) => readFile(new URL(path, import.meta.url), "utf8")),
);
const [odds, bets, settlement, performance, panels, page] = files;

test("all activity APIs require the owner and persist their domain records", () => {
  for (const source of [odds, bets, settlement, performance]) {
    assert.match(source, /authorizeOwner/);
  }
  assert.match(odds, /\.from\("bookmaker_odds"\)/);
  assert.match(odds, /\.from\("value_results"\)/);
  assert.match(bets, /\.from\("bets"\)/);
  assert.match(settlement, /settled_at/);
  assert.match(performance, /win_rate/);
  assert.match(performance, /roi/);
});

test("sidebar activities render working panels instead of future-build toasts", () => {
  assert.doesNotMatch(page, /mapped for the next build/);
  assert.match(page, /setWorkspaceView\(id\)/);
  assert.match(page, /<ActivityWorkspace/);
  for (const label of ["Value scanner", "Bet tracker", "Performance", "Post-match audit"]) {
    assert.match(panels, new RegExp(label));
  }
});

test("a failed provider run exposes a retry path", () => {
  assert.match(page, /activeRun\?\.research_status === "failed"/);
  assert.match(page, /Retry research/);
  assert.match(page, /startProviderRun\(activeRun\.id\)/);
});
