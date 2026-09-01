import { NextResponse } from "next/server";
import { z } from "zod";

import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const fixtureInput = z.object({
  home_team: z.string().trim().min(1).max(120),
  away_team: z.string().trim().min(1).max(120),
  competition: z.string().trim().max(120).nullable().optional(),
  kickoff: z.string().datetime({ offset: true }).nullable().optional(),
});

async function authorizeOwner() {
  const user = await getChatGPTUser();
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();

  return Boolean(
    user &&
      ownerEmail &&
      user.email.trim().toLowerCase() === ownerEmail,
  );
}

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

  const requestedLimit = Number(new URL(request.url).searchParams.get("limit"));
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 50)
    : 20;

  const { data, error } = await getSupabase()
    .from("fixtures")
    .select("id, home_team, away_team, competition, kickoff, status, canonical_home_team, canonical_away_team, canonical_competition, venue, identity_status, identity_confidence, identity_notes, identity_source_urls, identity_resolved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json(
      { error: "The fixtures table could not be read.", code: error.code },
      { status: 500 },
    );
  }

  return NextResponse.json({ connected: true, fixtures: data });
}

export async function POST(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) return configurationError();

  const parsed = fixtureInput.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the team names, competition and kickoff values." },
      { status: 400 },
    );
  }

  const { data, error } = await getSupabase()
    .from("fixtures")
    .insert(parsed.data)
    .select("id, home_team, away_team, competition, kickoff, status, canonical_home_team, canonical_away_team, canonical_competition, venue, identity_status, identity_confidence, identity_notes, identity_source_urls, identity_resolved_at, created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "The fixture could not be saved.", code: error.code },
      { status: 500 },
    );
  }

  return NextResponse.json({ fixture: data }, { status: 201 });
}
