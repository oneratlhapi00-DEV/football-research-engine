import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeOwner } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const idSchema = z.string().uuid();
const settlementInput = z.object({
  result: z.enum(["win", "loss", "push", "void"]),
  final_score: z.string().trim().max(40).nullable().optional(),
  audit_notes: z.string().trim().max(4000).nullable().optional(),
  error_classification: z
    .enum(["data", "team_news", "model", "tactics", "execution", "correlation", "variance"])
    .nullable()
    .optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  const parsedId = idSchema.safeParse((await params).id);
  const parsed = settlementInput.safeParse(await request.json().catch(() => null));
  if (!parsedId.success || !parsed.success) {
    return NextResponse.json({ error: "Check the settlement details." }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data: bet, error: readError } = await supabase
    .from("bets")
    .select("id, odds, stake")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError || !bet) return NextResponse.json({ error: "Bet record not found." }, { status: 404 });

  const odds = Number(bet.odds);
  const stake = Number(bet.stake);
  const profit =
    parsed.data.result === "win"
      ? stake * (odds - 1)
      : parsed.data.result === "loss"
        ? -stake
        : 0;
  const { data, error } = await supabase
    .from("bets")
    .update({
      ...parsed.data,
      profit,
      settled_at: new Date().toISOString(),
    })
    .eq("id", parsedId.data)
    .select("id, fixture_id, market, selection, odds, stake, result, profit, placed_at, final_score, audit_notes, error_classification, settled_at")
    .single();
  if (error) return NextResponse.json({ error: "The audit could not be saved." }, { status: 500 });
  return NextResponse.json({ bet: data });
}
