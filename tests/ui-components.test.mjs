import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({
  appType: "custom",
  configFile: false,
  root,
  resolve: { alias: { "@": root } },
  server: { middlewareMode: true },
});

after(async () => {
  await vite.close();
});

async function readCssTree(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const contents = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return readCssTree(entryPath);
      }
      return entry.name.endsWith(".css") ? readFile(entryPath, "utf8") : "";
    }),
  );
  return contents.join("\n");
}

test("emits the catalog's animation and scrolling utilities", async () => {
  const css = await readCssTree(path.join(root, "dist"));

  assert.match(css, /--tw-enter-opacity/);
  assert.match(css, /scrollbar-width:\s*thin/);
  assert.match(css, /scrollbar-width:\s*none/);
  assert.match(css, /scrollbar-gutter:\s*stable/);
  assert.match(css, /scroll-fade-reveal-b/);
  assert.match(css, /mask-image:/);
  assert.match(css, /tw-shimmer/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test("forwards progress semantics to the primitive", async () => {
  const { Progress } = await vite.ssrLoadModule("/components/ui/progress.tsx");
  const html = renderToStaticMarkup(React.createElement(Progress, { value: 37 }));

  assert.match(html, /aria-valuenow="37"/);
  assert.match(html, /aria-valuetext="37%"/);
  assert.match(html, /data-state="loading"/);
});

test("emits chart themes for the starter's media dark mode", async () => {
  const { ChartStyle } = await vite.ssrLoadModule("/components/ui/chart.tsx");
  const html = renderToStaticMarkup(
    React.createElement(ChartStyle, {
      id: "contract",
      config: {
        latency: { theme: { light: "#ffffff", dark: "#000000" } },
      },
    }),
  );

  assert.match(html, /\[data-chart=contract\]/);
  assert.match(html, /@media \(prefers-color-scheme: dark\)/);
  assert.doesNotMatch(html, /\.dark/);
});

test("renders sidebar skeletons deterministically", async () => {
  const { SidebarMenuSkeleton } = await vite.ssrLoadModule(
    "/components/ui/sidebar.tsx",
  );
  const first = renderToStaticMarkup(React.createElement(SidebarMenuSkeleton));
  const second = renderToStaticMarkup(React.createElement(SidebarMenuSkeleton));

  assert.equal(first, second);
  assert.match(first, /--skeleton-width:70%/);
});

test("probability model preserves complementary market mass", async () => {
  const { generateProbabilities } = await vite.ssrLoadModule(
    "/lib/research/probability.ts",
  );
  const team = {
    avg_goals_for: 1.6,
    avg_goals_against: 1.1,
    avg_xg: 1.7,
    avg_xga: 1.2,
    confidence: 0.72,
  };
  const result = generateProbabilities({
    home_team: team,
    away_team: { ...team, avg_goals_for: 1.2, avg_xg: 1.3 },
    data_quality: 0.78,
  });

  const oneXTwo = result.predictions.filter((item) => item.market === "1X2");
  const btts = result.predictions.filter((item) => item.market === "BTTS");
  assert.equal(result.predictions.length, 8);
  assert.ok(Math.abs(oneXTwo.reduce((sum, item) => sum + item.probability, 0) - 1) < 0.001);
  assert.ok(Math.abs(btts.reduce((sum, item) => sum + item.probability, 0) - 1) < 0.001);
  assert.ok(result.predictions.every((item) => item.fair_odds > 1));
});

test("probability model withholds output when core evidence is absent", async () => {
  const { generateProbabilities } = await vite.ssrLoadModule(
    "/lib/research/probability.ts",
  );
  const result = generateProbabilities({
    home_team: {
      avg_goals_for: null,
      avg_goals_against: null,
      avg_xg: null,
      avg_xga: null,
    },
    away_team: {
      avg_goals_for: null,
      avg_goals_against: null,
      avg_xg: null,
      avg_xga: null,
    },
    data_quality: 0.2,
  });

  assert.deepEqual(result.predictions, []);
  assert.match(result.warning, /withheld/i);
});

test("research response schema avoids unsupported URI formats", async () => {
  const { ResearchPayloadSchema } = await vite.ssrLoadModule(
    "/lib/research/schema.ts",
  );
  const { zodTextFormat } = await import("openai/helpers/zod");
  const format = zodTextFormat(
    ResearchPayloadSchema,
    "football_fixture_research",
  );
  const schema = JSON.stringify(format.schema);

  assert.doesNotMatch(schema, /"format":"uri"/);
  assert.match(schema, /"source_url"/);
  assert.match(schema, /"additionalProperties":false/);
});
