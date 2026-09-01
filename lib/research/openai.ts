import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { fixtureResearchInput, RESEARCH_INSTRUCTIONS } from "@/lib/research/prompt";
import {
  ResearchPayloadSchema,
  type ResearchPayload,
  type TeamResearch,
} from "@/lib/research/schema";

let client: OpenAI | null = null;

export function isOpenAIConfigured() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");
  if (!client) client = new OpenAI({ apiKey });
  return client;
}

export type FootballFixture = {
  id: string;
  home_team: string;
  away_team: string;
  competition: string | null;
  kickoff: string | null;
};

export async function startBackgroundResearch(
  runId: string,
  fixture: FootballFixture,
) {
  return getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5.6",
    background: true,
    store: true,
    reasoning: { effort: "high" },
    tools: [
      {
        type: "web_search",
        external_web_access: true,
        search_context_size: "high",
        user_location: {
          type: "approximate",
          country: "BW",
          timezone: "Africa/Gaborone",
        },
      },
    ],
    tool_choice: "required",
    include: ["web_search_call.action.sources"],
    instructions: RESEARCH_INSTRUCTIONS,
    input: fixtureResearchInput(fixture),
    text: {
      format: zodTextFormat(
        ResearchPayloadSchema,
        "football_fixture_research",
        {
          description:
            "A web-sourced fixture record with atomic claim provenance. Missing metrics are null.",
        },
      ),
    },
    max_output_tokens: 16_000,
    metadata: {
      research_run_id: runId,
      fixture_id: fixture.id,
      retrieval_policy: "public_web_only_claim_bound",
    },
    safety_identifier: runId,
  });
}

export async function retrieveBackgroundResearch(responseId: string) {
  return getOpenAI().responses.retrieve(responseId, {
    include: ["web_search_call.action.sources"],
  });
}

function normalizeHttpsUrl(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  try {
    const parsedUrl = new URL(value);
    if (parsedUrl.protocol !== "https:") return null;
    parsedUrl.hash = "";
    return parsedUrl.toString();
  } catch {
    return null;
  }
}

function collectWebSearchSourceUrls(response: { output?: unknown }) {
  const urls = new Set<string>();
  if (!Array.isArray(response.output)) return urls;

  for (const item of response.output) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as {
      type?: unknown;
      action?: { sources?: unknown };
    };
    if (candidate.type !== "web_search_call") continue;
    if (!Array.isArray(candidate.action?.sources)) continue;

    for (const source of candidate.action.sources) {
      if (!source || typeof source !== "object") continue;
      const url = normalizeHttpsUrl((source as { url?: unknown }).url);
      if (url) urls.add(url);
    }
  }

  return urls;
}

const teamMetricKeys = [
  "matches",
  "wins",
  "draws",
  "losses",
  "goals_for",
  "goals_against",
  "avg_goals_for",
  "avg_goals_against",
  "avg_xg",
  "avg_xga",
  "btts_rate",
  "over_15_rate",
  "over_25_rate",
  "under_35_rate",
  "avg_corners_for",
  "avg_corners_against",
  "avg_cards",
] as const;

function bindTeamMetrics(
  prefix: "home" | "away",
  team: TeamResearch,
  supportedClaimKeys: Set<string>,
): TeamResearch {
  const bound = { ...team };
  for (const key of teamMetricKeys) {
    if (!supportedClaimKeys.has(`${prefix}.${key}`)) bound[key] = null;
  }
  return bound;
}

export function parseResearchResponse(response: {
  status?: string | null;
  output_text?: string;
  output?: unknown;
}): ResearchPayload {
  if (response.status !== "completed") {
    throw new Error(`Research response ended with status ${response.status}.`);
  }
  if (!response.output_text) {
    throw new Error("Research response did not include structured output.");
  }

  const retrievedWebUrls = collectWebSearchSourceUrls(response);
  if (!retrievedWebUrls.size) {
    throw new Error(
      "Research response did not expose any verifiable web-search source URLs.",
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(response.output_text);
  } catch {
    throw new Error("Research response was not valid JSON.");
  }

  const validated = ResearchPayloadSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error("Research response failed schema validation.");
  }

  const sources = validated.data.sources.flatMap((source) => {
    const url = normalizeHttpsUrl(source.url);
    return url && retrievedWebUrls.has(url) ? [{ ...source, url }] : [];
  });
  if (!sources.length) {
    throw new Error(
      "Research output cited no source that matched the web-search source ledger.",
    );
  }

  const retainedSourceUrls = new Set(sources.map((source) => source.url));
  const claims = validated.data.claims.map((claim) => {
    const sourceUrl = normalizeHttpsUrl(claim.source_url);
    const sourceVerified = Boolean(
      sourceUrl && retainedSourceUrls.has(sourceUrl),
    );

    if (claim.evidence_status === "supported" && sourceVerified) {
      return { ...claim, source_url: sourceUrl };
    }

    return {
      ...claim,
      value_text: null,
      value_number: null,
      source_url: sourceVerified ? sourceUrl : null,
      evidence_status:
        claim.evidence_status === "conflicting"
          ? ("conflicting" as const)
          : ("unsupported" as const),
    };
  });

  const supportedClaimKeys = new Set(
    claims
      .filter((claim) => claim.evidence_status === "supported")
      .map((claim) => claim.claim_key),
  );

  const identitySourceUrls = validated.data.fixture_identity.source_urls
    .map(normalizeHttpsUrl)
    .filter(
      (url): url is string => Boolean(url && retainedSourceUrls.has(url)),
    );
  const identityConfidence =
    validated.data.fixture_identity.identity_confidence ?? 0;
  const identityStatus =
    validated.data.fixture_identity.identity_status === "resolved" &&
    identitySourceUrls.length > 0 &&
    identityConfidence >= 0.7
      ? "resolved"
      : validated.data.fixture_identity.identity_status === "not_found"
        ? "not_found"
        : "ambiguous";

  if (
    identityStatus === "resolved" &&
    !claims.some(
      (claim) =>
        claim.evidence_status === "supported" &&
        claim.claim_type === "identity",
    )
  ) {
    throw new Error(
      "Resolved fixture identity did not include an atomic supported identity claim.",
    );
  }

  const h2h = { ...validated.data.h2h };
  for (const key of [
    "matches",
    "home_wins",
    "draws",
    "away_wins",
    "avg_goals",
    "btts_rate",
    "over_25_rate",
  ] as const) {
    if (!supportedClaimKeys.has(`h2h.${key}`)) h2h[key] = null;
  }

  return {
    ...validated.data,
    fixture_identity: {
      ...validated.data.fixture_identity,
      identity_status: identityStatus,
      source_urls: identitySourceUrls,
    },
    home_team: bindTeamMetrics(
      "home",
      validated.data.home_team,
      supportedClaimKeys,
    ),
    away_team: bindTeamMetrics(
      "away",
      validated.data.away_team,
      supportedClaimKeys,
    ),
    h2h,
    claims,
    tactical_notes: claims
      .filter(
        (claim) =>
          claim.claim_type === "tactical" &&
          claim.evidence_status === "supported",
      )
      .map((claim) => claim.statement),
    sources,
    team_news: validated.data.team_news.flatMap((item) => {
      const sourceUrl = normalizeHttpsUrl(item.source_url);
      return sourceUrl && retainedSourceUrls.has(sourceUrl)
        ? [{ ...item, source_url: sourceUrl }]
        : [];
    }),
    data_quality: Math.min(
      validated.data.data_quality,
      claims.filter((claim) => claim.evidence_status === "supported").length /
        Math.max(claims.length, 1),
    ),
  };
}

export function safeProviderError(error: unknown) {
  if (error instanceof OpenAI.APIError) {
    return `OpenAI request failed (${error.status || "unknown status"}): ${error.message}`.slice(
      0,
      500,
    );
  }
  if (error instanceof Error) return error.message.slice(0, 500);
  return "Unknown research provider error.";
}
