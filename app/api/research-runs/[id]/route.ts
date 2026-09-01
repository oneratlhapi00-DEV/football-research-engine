import { NextResponse } from "next/server";
import { z } from "zod";

import {
  isOpenAIConfigured,
  parseResearchResponse,
  retrieveBackgroundResearch,
  safeProviderError,
} from "@/lib/research/openai";
import {
  getResearchRunBundle,
  markResearchRunFailed,
  persistCompletedResearch,
} from "@/lib/research/persistence";
import { authorizeOwner } from "@/lib/server/owner";
import { isSupabaseConfigured } from "@/lib/supabase";

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await authorizeOwner())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  const parsedId = idSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid research run ID." }, { status: 400 });
  }

  let bundle = await getResearchRunBundle(parsedId.data);
  if (!bundle) return NextResponse.json({ error: "Research run not found." }, { status: 404 });

  const run = bundle.research_run;
  if (
    run.research_status === "running" &&
    run.provider_response_id &&
    isOpenAIConfigured()
  ) {
    try {
      const providerResponse = await retrieveBackgroundResearch(
        run.provider_response_id,
      );
      if (providerResponse.status === "completed") {
        const research = parseResearchResponse(providerResponse);
        await persistCompletedResearch(run.id, run.fixture_id, research);
        bundle = (await getResearchRunBundle(run.id)) ?? bundle;
      } else if (
        !["queued", "in_progress"].includes(providerResponse.status || "")
      ) {
        await markResearchRunFailed(
          run.id,
          `OpenAI background response ended with status ${providerResponse.status}.`,
        );
        bundle = (await getResearchRunBundle(run.id)) ?? bundle;
      }
    } catch (error) {
      const message = safeProviderError(error);
      await markResearchRunFailed(run.id, message);
      bundle = (await getResearchRunBundle(run.id)) ?? bundle;
    }
  }

  return NextResponse.json(bundle, {
    headers: { "Cache-Control": "no-store" },
  });
}

