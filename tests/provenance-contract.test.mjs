import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [schema, parser, persistence, migration, health] = await Promise.all([
  readFile(new URL("../lib/research/schema.ts", import.meta.url), "utf8"),
  readFile(new URL("../lib/research/openai.ts", import.meta.url), "utf8"),
  readFile(new URL("../lib/research/persistence.ts", import.meta.url), "utf8"),
  readFile(
    new URL(
      "../supabase/migrations/20260901_claim_provenance_fixture_identity_v4.sql",
      import.meta.url,
    ),
    "utf8",
  ),
  readFile(new URL("../app/api/health/route.ts", import.meta.url), "utf8"),
]);

test("research output requires atomic provenance and identity status", () => {
  assert.match(schema, /claims: z\.array\(ResearchClaimSchema\)/);
  assert.match(schema, /identity_status: z\.enum/);
  assert.match(schema, /sample_definition: z\.string\(\)\.nullable\(\)/);
});

test("only source-ledger URLs can support claims", () => {
  assert.match(parser, /retainedSourceUrls\.has\(sourceUrl\)/);
  assert.match(parser, /evidence_status === "supported" && sourceVerified/);
  assert.match(parser, /bindTeamMetrics/);
});

test("unresolved fixture identity fails closed before probability generation", () => {
  const identityGate = persistence.indexOf("if (!identityResolved)");
  const modelGeneration = persistence.indexOf("generateProbabilities(research)");
  assert.ok(identityGate >= 0);
  assert.ok(modelGeneration > identityGate);
  assert.match(persistence, /status: "identity_review"/);
});

test("database enforces supported-claim source binding with RLS", () => {
  assert.match(migration, /research_claims_supported_source_check/);
  assert.match(migration, /source_id is not null/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /revoke all on public\.research_claims from anon, authenticated/);
});

test("health route reports backend contracts without exposing secrets", () => {
  assert.match(health, /claim_provenance: "v4"/);
  assert.doesNotMatch(health, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(health, /OPENAI_API_KEY/);
});
