import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeOwner } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const betInput = z.object({
  fixture_id: z.string().uuid().nullable(),
  market: z.string().trim().min(1).max(120),
  selection: z.string().trim().min(1).max(160),
  odds: z.number().gt(1).max(1000),
  stake: z.number().gt(0).max(1_000_000),
});

const fields =
  "id, fixture_id, market, selection, odds, stake, result, profit, placed_at, final_score, audit_notes, error_classification, settled_at, fixtures(home_team, away_team)";

export async function GET(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const fixtureId = new URL(request.url).searchParams.get("fixture_id");
  let query = getSupabase().from("bets").select(fields).order("placed_at", { ascending: false }).limit(200);
  if (fixtureId) {
    const parsedId = z.string().uuid().safeParse(fixtureId);
    if (!parsedId.success) {
      return NextResponse.json({ error: "Invalid fixture ID." }, { status: 400 });
    }
    query = query.eq("fixture_id", parsedId.data);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Bet records could not be read." }, { status: 500 });
  return NextResponse.json({ bets: data ?? [] });
}

export async function POST(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const parsed = betInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the selection, decimal odds and stake." }, { status: 400 });
  }
  const { data, error } = await getSupabase()
    .from("bets")
    .insert({ ...parsed.data, result: "pending" })
    .select(fields)
    .single();
  if (error) return NextResponse.json({ error: "The bet record could not be saved." }, { status: 500 });
  return NextResponse.json({ bet: data }, { status: 201 });
}
