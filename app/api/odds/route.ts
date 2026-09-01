import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeOwner } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const fixtureIdSchema = z.string().uuid();
const quoteInput = z.object({
  fixture_id: z.string().uuid(),
  research_run_id: z.string().uuid().nullable().optional(),
  bookmaker: z.string().trim().min(1).max(80),
  jurisdiction: z.string().trim().min(2).max(40).default("BW"),
  market: z.string().trim().min(1).max(120),
  selection: z.string().trim().min(1).max(160),
  line: z.number().nullable().optional(),
  odds: z.number().gt(1).max(1000),
  is_verified: z.boolean().default(false),
  source_url: z.string().url().nullable().optional(),
});

function unavailable() {
  return NextResponse.json(
    { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) return unavailable();

  const parsedId = fixtureIdSchema.safeParse(
    new URL(request.url).searchParams.get("fixture_id"),
  );
  if (!parsedId.success) {
    return NextResponse.json({ error: "A valid fixture ID is required." }, { status: 400 });
  }

  const supabase = getSupabase();
  const [quotes, values] = await Promise.all([
    supabase
      .from("bookmaker_odds")
      .select("id, fixture_id, research_run_id, bookmaker, jurisdiction, market, selection, line, odds, is_verified, source_url, recorded_at")
      .eq("fixture_id", parsedId.data)
      .order("recorded_at", { ascending: false })
      .limit(100),
    supabase
      .from("value_results")
      .select("id, fixture_id, research_run_id, market, selection, probability, fair_odds, bookmaker_odds, expected_value, created_at")
      .eq("fixture_id", parsedId.data)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const error = quotes.error || values.error;
  if (error) {
    return NextResponse.json({ error: "Saved prices could not be read." }, { status: 500 });
  }
  return NextResponse.json({ quotes: quotes.data ?? [], value_results: values.data ?? [] });
}

export async function POST(request: Request) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) return unavailable();

  const parsed = quoteInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the bookmaker, market, selection and decimal odds." }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data: quote, error: quoteError } = await supabase
    .from("bookmaker_odds")
    .insert({ ...parsed.data, source_url: parsed.data.source_url || null })
    .select("id, fixture_id, research_run_id, bookmaker, jurisdiction, market, selection, line, odds, is_verified, source_url, recorded_at")
    .single();
  if (quoteError) {
    return NextResponse.json({ error: "The bookmaker price could not be saved." }, { status: 500 });
  }

  const { data: prediction } = await supabase
    .from("predictions")
    .select("research_run_id, market, selection, probability, fair_odds")
    .eq("fixture_id", parsed.data.fixture_id)
    .eq("market", parsed.data.market)
    .eq("selection", parsed.data.selection)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let valueResult = null;
  if (prediction) {
    const probability = Number(prediction.probability);
    const expectedValue = probability * parsed.data.odds - 1;
    const { data, error } = await supabase
      .from("value_results")
      .insert({
        fixture_id: parsed.data.fixture_id,
        research_run_id: parsed.data.research_run_id || prediction.research_run_id,
        market: prediction.market,
        selection: prediction.selection,
        probability,
        fair_odds: prediction.fair_odds,
        bookmaker_odds: parsed.data.odds,
        expected_value: expectedValue,
      })
      .select("id, market, selection, probability, fair_odds, bookmaker_odds, expected_value, created_at")
      .single();
    if (error) {
      return NextResponse.json(
        { error: "The price was saved, but its value calculation could not be saved.", quote },
        { status: 500 },
      );
    }
    valueResult = data;
  }

  return NextResponse.json({ quote, value_result: valueResult }, { status: 201 });
}
