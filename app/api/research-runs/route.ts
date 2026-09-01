import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeOwner } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const researchRunInput = z.object({
  fixture_id: z.string().uuid(),
});

const researchRunFields =
  "id, fixture_id, research_status, data_quality, model_version, provider_response_id, error_message, started_at, completed_at, created_at, updated_at";

function configurationError() {
  return NextResponse.json(
    {
      error:
        "Supabase is not configured for this Site yet. Add the hosted environment values and redeploy.",
      code: "SUPABASE_NOT_CONFIGURED",
    },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) return configurationError();

  const fixtureId = new URL(request.url).searchParams.get("fixture_id");
  const parsed = researchRunInput.safeParse({ fixture_id: fixtureId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid fixture ID is required." },
      { status: 400 },
    );
  }

  const { data, error } = await getSupabase()
    .from("research_runs")
    .select(researchRunFields)
    .eq("fixture_id", parsed.data.fixture_id)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    return NextResponse.json(
      { error: "Research runs could not be read.", code: error.code },
      { status: 500 },
    );
  }

  return NextResponse.json({ research_runs: data });
}

export async function POST(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) return configurationError();

  const parsed = researchRunInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid fixture ID is required." },
      { status: 400 },
    );
  }

  const supabase = getSupabase();
  const { data: fixture, error: fixtureError } = await supabase
    .from("fixtures")
    .select("id")
    .eq("id", parsed.data.fixture_id)
    .maybeSingle();

  if (fixtureError) {
    return NextResponse.json(
      { error: "The fixture could not be verified.", code: fixtureError.code },
      { status: 500 },
    );
  }

  if (!fixture) {
    return NextResponse.json({ error: "Fixture not found." }, { status: 404 });
  }

  const { data: activeRun, error: activeRunError } = await supabase
    .from("research_runs")
    .select(researchRunFields)
    .eq("fixture_id", parsed.data.fixture_id)
    .in("research_status", ["pending", "running"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (activeRunError) {
    return NextResponse.json(
      {
        error: "The active research run could not be checked.",
        code: activeRunError.code,
      },
      { status: 500 },
    );
  }

  if (activeRun) {
    return NextResponse.json({ research_run: activeRun, created: false });
  }

  const { data, error } = await supabase
    .from("research_runs")
    .insert({
      fixture_id: parsed.data.fixture_id,
      research_status: "pending",
      model_version: "v0.1-queue",
    })
    .select(researchRunFields)
    .single();

  if (error) {
    if (error.code === "23505") {
      const { data: racedRun } = await supabase
        .from("research_runs")
        .select(researchRunFields)
        .eq("fixture_id", parsed.data.fixture_id)
        .in("research_status", ["pending", "running"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (racedRun) {
        return NextResponse.json({ research_run: racedRun, created: false });
      }
    }
    return NextResponse.json(
      { error: "The research run could not be created.", code: error.code },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { research_run: data, created: true },
    { status: 201 },
  );
}
