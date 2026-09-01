import { NextResponse } from "next/server";

import { isOpenAIConfigured } from "@/lib/research/openai";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  const openaiConfigured = isOpenAIConfigured();

  if (!supabaseConfigured) {
    return NextResponse.json(
      {
        status: "degraded",
        services: {
          supabase: "unconfigured",
          openai: openaiConfigured ? "configured" : "unconfigured",
        },
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const { error } = await getSupabase()
    .from("fixtures")
    .select("id", { count: "exact", head: true });

  const healthy = !error && openaiConfigured;
  return NextResponse.json(
    {
      status: healthy ? "healthy" : "degraded",
      services: {
        supabase: error ? "error" : "connected",
        openai: openaiConfigured ? "configured" : "unconfigured",
      },
      contracts: {
        fixture_identity: "v4",
        claim_provenance: "v4",
        retrieval: "public_web_only",
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
