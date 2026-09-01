import { getSupabase } from "@/lib/supabase";
import {
  generateProbabilities,
  type ProbabilityResult,
} from "@/lib/research/probability";
import type { ResearchPayload, TeamResearch } from "@/lib/research/schema";

const researchOutputTables = [
  "research_claims",
  "research_sources",
  "team_statistics",
  "team_news",
  "h2h_statistics",
  "predictions",
] as const;

function teamStatisticsRow(
  fixtureId: string,
  runId: string,
  team: TeamResearch,
) {
  return {
    fixture_id: fixtureId,
    research_run_id: runId,
    team: team.name,
    sample_type: team.sample_type,
    matches: team.matches,
    wins: team.wins,
    draws: team.draws,
    losses: team.losses,
    goals_for: team.goals_for,
    goals_against: team.goals_against,
    avg_goals_for: team.avg_goals_for,
    avg_goals_against: team.avg_goals_against,
    avg_xg: team.avg_xg,
    avg_xga: team.avg_xga,
    btts_rate: team.btts_rate,
    over_15_rate: team.over_15_rate,
    over_25_rate: team.over_25_rate,
    under_35_rate: team.under_35_rate,
    avg_corners_for: team.avg_corners_for,
    avg_corners_against: team.avg_corners_against,
    avg_cards: team.avg_cards,
    confidence: team.confidence,
  };
}

async function clearRunOutputs(runId: string) {
  const supabase = getSupabase();
  for (const table of researchOutputTables) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("research_run_id", runId);
    if (error) throw new Error(`Could not reset ${table}: ${error.message}`);
  }
}

export async function persistCompletedResearch(
  runId: string,
  fixtureId: string,
  research: ResearchPayload,
): Promise<ProbabilityResult | null> {
  const supabase = getSupabase();
  await clearRunOutputs(runId);

  const sourceRows = research.sources.map((source) => ({
    fixture_id: fixtureId,
    research_run_id: runId,
    source_name: source.name,
    source_url: source.url,
    source_type: source.source_type,
    purpose: source.purpose,
    reliability_score: source.reliability_score,
    ledger_verified: true,
  }));
  const sourceIdByUrl = new Map<string, string>();
  if (sourceRows.length) {
    const { data, error } = await supabase
      .from("research_sources")
      .insert(sourceRows)
      .select("id, source_url");
    if (error) throw new Error(`Could not save research_sources: ${error.message}`);
    for (const source of data ?? []) sourceIdByUrl.set(source.source_url, source.id);
  }

  const claimRows = research.claims.map((claim) => ({
    fixture_id: fixtureId,
    research_run_id: runId,
    claim_key: claim.claim_key,
    subject: claim.subject,
    claim_type: claim.claim_type,
    statement: claim.statement,
    value_text: claim.value_text,
    value_number: claim.value_number,
    value_unit: claim.value_unit,
    sample_definition: claim.sample_definition,
    source_id: claim.source_url ? sourceIdByUrl.get(claim.source_url) ?? null : null,
    source_url: claim.source_url,
    evidence_status: claim.evidence_status,
    confidence: claim.confidence,
  }));
  if (claimRows.length) {
    const { error } = await supabase.from("research_claims").insert(claimRows);
    if (error) throw new Error(`Could not save research_claims: ${error.message}`);
  }

  const identity = research.fixture_identity;
  const identityResolved = identity.identity_status === "resolved";
  const { error: identityError } = await supabase
    .from("fixtures")
    .update({
      canonical_home_team: identity.home_team,
      canonical_away_team: identity.away_team,
      canonical_competition: identity.competition,
      kickoff: identity.kickoff,
      venue: identity.venue,
      identity_status: identity.identity_status,
      identity_confidence: identity.identity_confidence,
      identity_notes: identity.identity_notes,
      identity_source_urls: identity.source_urls,
      identity_resolved_at: identityResolved ? new Date().toISOString() : null,
      status: identityResolved ? "researching" : "identity_review",
      updated_at: new Date().toISOString(),
    })
    .eq("id", fixtureId);
  if (identityError) {
    throw new Error(`Could not persist fixture identity: ${identityError.message}`);
  }

  if (!identityResolved) {
    const { error } = await supabase
      .from("research_runs")
      .update({
        research_status: "failed",
        research_summary: { evidence: research },
        data_quality: research.data_quality,
        error_message:
          "Fixture identity could not be resolved unambiguously from verified web evidence.",
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", runId);
    if (error) throw new Error(`Could not save identity review state: ${error.message}`);
    return null;
  }

  const model = generateProbabilities(research);

  const { error: statisticsError } = await supabase
    .from("team_statistics")
    .insert([
      teamStatisticsRow(fixtureId, runId, research.home_team),
      teamStatisticsRow(fixtureId, runId, research.away_team),
    ]);
  if (statisticsError) {
    throw new Error(`Could not save team_statistics: ${statisticsError.message}`);
  }

  const newsRows = research.team_news.map((news) => ({
    fixture_id: fixtureId,
    research_run_id: runId,
    team: news.team,
    player_name: news.player_name,
    news_type: news.news_type,
    status: news.status,
    description: news.description,
    source_url: news.source_url,
    confidence: news.confidence,
  }));
  if (newsRows.length) {
    const { error } = await supabase.from("team_news").insert(newsRows);
    if (error) throw new Error(`Could not save team_news: ${error.message}`);
  }

  const { error: h2hError } = await supabase.from("h2h_statistics").insert([
    {
      fixture_id: fixtureId,
      research_run_id: runId,
      matches: research.h2h.matches,
      home_wins: research.h2h.home_wins,
      draws: research.h2h.draws,
      away_wins: research.h2h.away_wins,
      avg_goals: research.h2h.avg_goals,
      btts_rate: research.h2h.btts_rate,
      over_25_rate: research.h2h.over_25_rate,
    },
  ]);
  if (h2hError) {
    throw new Error(`Could not save h2h_statistics: ${h2hError.message}`);
  }

  const predictionRows = model.predictions.map((item) => ({
    fixture_id: fixtureId,
    research_run_id: runId,
    market: item.market,
    selection: item.selection,
    probability: item.probability,
    fair_odds: item.fair_odds,
    confidence: item.confidence,
    model_version: item.model_version,
  }));
  if (predictionRows.length) {
    const { error } = await supabase.from("predictions").insert(predictionRows);
    if (error) throw new Error(`Could not save predictions: ${error.message}`);
  }

  const { error: runError } = await supabase
    .from("research_runs")
    .update({
      research_status: "completed",
      research_summary: { evidence: research, model },
      data_quality: research.data_quality,
      model_version: model.model_version,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      error_message: null,
    })
    .eq("id", runId);
  if (runError) throw new Error(`Could not complete research run: ${runError.message}`);

  const { error: fixtureError } = await supabase
    .from("fixtures")
    .update({ status: "researched", updated_at: new Date().toISOString() })
    .eq("id", fixtureId);
  if (fixtureError) {
    throw new Error(`Could not update fixture status: ${fixtureError.message}`);
  }

  return model;
}

export async function markResearchRunFailed(runId: string, message: string) {
  const { error } = await getSupabase()
    .from("research_runs")
    .update({
      research_status: "failed",
      error_message: message.slice(0, 500),
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", runId);
  if (error) throw new Error(`Could not mark research run failed: ${error.message}`);
}

export async function getResearchRunBundle(runId: string) {
  const supabase = getSupabase();
  const [run, predictions, sources, claims, statistics, news, h2h] = await Promise.all([
    supabase.from("research_runs").select("*").eq("id", runId).maybeSingle(),
    supabase
      .from("predictions")
      .select("id, market, selection, probability, fair_odds, confidence, model_version")
      .eq("research_run_id", runId)
      .order("market"),
    supabase
      .from("research_sources")
      .select("id, source_name, source_url, source_type, reliability_score, retrieved_at")
      .eq("research_run_id", runId)
      .order("reliability_score", { ascending: false }),
    supabase
      .from("research_claims")
      .select("*")
      .eq("research_run_id", runId)
      .order("claim_key"),
    supabase
      .from("team_statistics")
      .select("*")
      .eq("research_run_id", runId),
    supabase.from("team_news").select("*").eq("research_run_id", runId),
    supabase
      .from("h2h_statistics")
      .select("*")
      .eq("research_run_id", runId)
      .maybeSingle(),
  ]);

  const firstError = [run, predictions, sources, claims, statistics, news, h2h].find(
    (result) => result.error,
  )?.error;
  if (firstError) throw new Error(`Could not read research outputs: ${firstError.message}`);
  if (!run.data) return null;

  return {
    research_run: run.data,
    predictions: predictions.data ?? [],
    sources: sources.data ?? [],
    claims: claims.data ?? [],
    team_statistics: statistics.data ?? [],
    team_news: news.data ?? [],
    h2h: h2h.data,
  };
}

