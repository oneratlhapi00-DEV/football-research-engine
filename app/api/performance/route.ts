import { NextResponse } from "next/server";

import { authorizeOwner } from "@/lib/server/owner";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const { data, error } = await getSupabase()
    .from("bets")
    .select("market, stake, result, profit")
    .order("placed_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Performance could not be calculated." }, { status: 500 });

  const bets = data ?? [];
  const settled = bets.filter((bet) => bet.result && bet.result !== "pending");
  const decided = settled.filter((bet) => bet.result === "win" || bet.result === "loss");
  const totalStake = settled.reduce((sum, bet) => sum + Number(bet.stake || 0), 0);
  const profit = settled.reduce((sum, bet) => sum + Number(bet.profit || 0), 0);
  const wins = decided.filter((bet) => bet.result === "win").length;
  const groups = new Map<string, { bets: number; stake: number; profit: number }>();
  for (const bet of settled) {
    const group = groups.get(bet.market) || { bets: 0, stake: 0, profit: 0 };
    group.bets += 1;
    group.stake += Number(bet.stake || 0);
    group.profit += Number(bet.profit || 0);
    groups.set(bet.market, group);
  }

  return NextResponse.json({
    summary: {
      total_bets: bets.length,
      pending_bets: bets.length - settled.length,
      settled_bets: settled.length,
      wins,
      losses: decided.length - wins,
      total_stake: totalStake,
      profit,
      roi: totalStake ? profit / totalStake : 0,
      win_rate: decided.length ? wins / decided.length : 0,
    },
    by_market: Array.from(groups, ([market, values]) => ({
      market,
      ...values,
      roi: values.stake ? values.profit / values.stake : 0,
    })).sort((a, b) => b.bets - a.bets),
  });
}
