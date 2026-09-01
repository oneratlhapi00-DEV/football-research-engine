import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { fixtureResearchInput, RESEARCH_INSTRUCTIONS } from "@/lib/research/prompt";
import {
  ResearchPayloadSchema,
  type ResearchPayload,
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
    // Web search is the worker's only tool, so required means every run must
    // perform live retrieval rather than answer from model memory alone.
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
            "A web-sourced, pre-kickoff football fixture evidence record. Missing metrics are null.",
        },
      ),
    },
    max_output_tokens: 12_000,
    metadata: {
      research_run_id: runId,
      fixture_id: fixture.id,
      retrieval_policy: "public_web_only",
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

  // The model may describe a source in structured output, but only URLs that
  // were actually returned by the Responses API web-search ledger are trusted.
  const sources = validated.data.sources.flatMap((source) => {
    const url = normalizeHttpsUrl(source.url);
    return url && retrievedWebUrls.has(url) ? [{ ...source, url }] : [];
  });

  if (!sources.length) {
    throw new Error(
      "Research output cited no source that matched the web-search source ledger.",
    );
  }

  return {
    ...validated.data,
    sources,
    team_news: validated.data.team_news.map((item) => {
      const sourceUrl = normalizeHttpsUrl(item.source_url);
      return {
        ...item,
        source_url:
          sourceUrl && retrievedWebUrls.has(sourceUrl) ? sourceUrl : null,
      };
    }),
    data_quality: Math.min(validated.data.data_quality, sources.length ? 1 : 0.25),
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
