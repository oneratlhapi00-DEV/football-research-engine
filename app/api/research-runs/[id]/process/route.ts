import { NextResponse } from "next/server";
import { z } from "zod";

import {
  isOpenAIConfigured,
  safeProviderError,
  startBackgroundResearch,
} from "@/lib/research/openai";
import {
  getResearchRunBundle,
  markResearchRunFailed,
} from "@/lib/research/persistence";
import { authorizeOwner, configurationError } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const idSchema = z.string().uuid();

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return configurationError(
      "Supabase is not configured for this Site.",
      "SUPABASE_NOT_CONFIGURED",
    );
  }
  if (!isOpenAIConfigured()) {
    return configurationError(
      "OpenAI is not configured for this Site. Add OPENAI_API_KEY and redeploy.",
      "OPENAI_NOT_CONFIGURED",
    );
  }

  const parsedId = idSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid research run ID." }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data: run, error: runError } = await supabase
    .from("research_runs")
    .select("id, fixture_id, research_status, provider_response_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (runError) {
    return NextResponse.json({ error: "Research run could not be read." }, { status: 500 });
  }
  if (!run) return NextResponse.json({ error: "Research run not found." }, { status: 404 });

  if (run.research_status === "completed") {
    return NextResponse.json(await getResearchRunBundle(run.id));
  }
  if (run.research_status === "running" && run.provider_response_id) {
    return NextResponse.json(
      { research_run: run, provider_status: "in_progress" },
      { status: 202 },
    );
  }
  if (!["pending", "failed"].includes(run.research_status)) {
    return NextResponse.json(
      { error: `Research run cannot start from ${run.research_status}.` },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const { data: claimed, error: claimError } = await supabase
    .from("research_runs")
    .update({
      research_status: "running",
      provider_response_id: null,
      error_message: null,
      started_at: now,
      completed_at: null,
      updated_at: now,
    })
    .eq("id", run.id)
    .in("research_status", ["pending", "failed"])
    .select("id, fixture_id")
    .maybeSingle();
  if (claimError || !claimed) {
    return NextResponse.json(
      { error: "Research run was already claimed by another request." },
      { status: 409 },
    );
  }

  const { data: fixture, error: fixtureError } = await supabase
    .from("fixtures")
    .select("id, home_team, away_team, competition, kickoff")
    .eq("id", claimed.fixture_id)
    .maybeSingle();
  if (fixtureError || !fixture) {
    await markResearchRunFailed(run.id, "The linked fixture could not be loaded.");
    return NextResponse.json({ error: "Linked fixture not found." }, { status: 404 });
  }

  try {
    const providerResponse = await startBackgroundResearch(run.id, fixture);
    const { error: updateError } = await supabase
      .from("research_runs")
      .update({
        provider_response_id: providerResponse.id,
        model_version: process.env.OPENAI_MODEL || "gpt-5.5",
        updated_at: new Date().toISOString(),
      })
      .eq("id", run.id);
    if (updateError) throw new Error("Could not attach the provider response ID.");

    return NextResponse.json(
      {
        research_run: {
          id: run.id,
          fixture_id: run.fixture_id,
          research_status: "running",
          provider_response_id: providerResponse.id,
        },
        provider_status: providerResponse.status,
      },
      { status: 202 },
    );
  } catch (error) {
    const message = safeProviderError(error);
    await markResearchRunFailed(run.id, message);
    return NextResponse.json(
      { error: "The research provider could not start the run.", detail: message },
      { status: 502 },
    );
  }
}

