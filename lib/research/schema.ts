import { z } from "zod";

const count = z.number().int().nonnegative().nullable();
const metric = z.number().nonnegative().nullable();
const rate = z.number().min(0).max(1).nullable();

export const TeamResearchSchema = z.object({
  name: z.string(),
  sample_type: z.enum(["home", "away", "overall", "mixed"]),
  matches: count,
  wins: count,
  draws: count,
  losses: count,
  goals_for: metric,
  goals_against: metric,
  avg_goals_for: metric,
  avg_goals_against: metric,
  avg_xg: metric,
  avg_xga: metric,
  btts_rate: rate,
  over_15_rate: rate,
  over_25_rate: rate,
  under_35_rate: rate,
  avg_corners_for: metric,
  avg_corners_against: metric,
  avg_cards: metric,
  confidence: rate,
  form_notes: z.string(),
});

export const ResearchPayloadSchema = z.object({
  fixture_identity: z.object({
    home_team: z.string(),
    away_team: z.string(),
    competition: z.string().nullable(),
    kickoff: z.string().nullable(),
    as_of: z.string(),
    fixture_status: z.string(),
    identity_notes: z.string(),
  }),
  home_team: TeamResearchSchema,
  away_team: TeamResearchSchema,
  h2h: z.object({
    matches: count,
    home_wins: count,
    draws: count,
    away_wins: count,
    avg_goals: metric,
    btts_rate: rate,
    over_25_rate: rate,
    notes: z.string(),
  }),
  team_news: z.array(
    z.object({
      team: z.string(),
      player_name: z.string().nullable(),
      news_type: z.string(),
      status: z.string(),
      description: z.string(),
      // Structured Outputs supports only a subset of JSON Schema. Keep URLs
      // as plain strings here and validate HTTPS after the response returns;
      // z.string().url() emits the unsupported `format: "uri"` keyword.
      source_url: z.string().nullable(),
      confidence: rate,
    }),
  ),
  tactical_notes: z.array(z.string()),
  sources: z.array(
    z.object({
      name: z.string(),
      url: z.string(),
      source_type: z.enum([
        "official",
        "statistics",
        "news",
        "other",
      ]),
      purpose: z.string(),
      reliability_score: rate,
    }),
  ),
  strongest_supporting_factor: z.string(),
  strongest_counter_factor: z.string(),
  invalidation_condition: z.string(),
  missing_critical_evidence: z.array(z.string()),
  data_quality: z.number().min(0).max(1),
});

export type TeamResearch = z.infer<typeof TeamResearchSchema>;
export type ResearchPayload = z.infer<typeof ResearchPayloadSchema>;
