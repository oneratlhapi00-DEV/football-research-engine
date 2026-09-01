import type { ResearchPayload, TeamResearch } from "@/lib/research/schema";

export const PROBABILITY_MODEL_VERSION = "poisson-evidence-v0.2";

export type ModelPrediction = {
  market: string;
  selection: string;
  probability: number;
  fair_odds: number;
  confidence: number;
  model_version: string;
};

export type ProbabilityResult = {
  model_version: string;
  expected_goals: { home: number; away: number } | null;
  predictions: ModelPrediction[];
  warning: string | null;
};

function averageAvailable(values: Array<number | null>) {
  const available = values.filter((value): value is number => value !== null);
  if (available.length === 0) return null;
  return available.reduce((sum, value) => sum + value, 0) / available.length;
}

function attackingRate(team: TeamResearch) {
  return averageAvailable([team.avg_goals_for, team.avg_xg]);
}

function defensiveRate(team: TeamResearch) {
  return averageAvailable([team.avg_goals_against, team.avg_xga]);
}

function factorial(value: number) {
  let result = 1;
  for (let index = 2; index <= value; index += 1) result *= index;
  return result;
}

function poisson(goals: number, lambda: number) {
  return (Math.exp(-lambda) * lambda ** goals) / factorial(goals);
}

function clampLambda(value: number) {
  return Math.min(Math.max(value, 0.15), 4.5);
}

function round(value: number, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function prediction(
  market: string,
  selection: string,
  probability: number,
  confidence: number,
): ModelPrediction {
  return {
    market,
    selection,
    probability: round(probability),
    fair_odds: round(1 / probability, 3),
    confidence: round(confidence),
    model_version: PROBABILITY_MODEL_VERSION,
  };
}

export function generateProbabilities(
  research: ResearchPayload,
): ProbabilityResult {
  const homeAttack = attackingRate(research.home_team);
  const awayDefence = defensiveRate(research.away_team);
  const awayAttack = attackingRate(research.away_team);
  const homeDefence = defensiveRate(research.home_team);

  if (
    homeAttack === null ||
    awayDefence === null ||
    awayAttack === null ||
    homeDefence === null
  ) {
    return {
      model_version: PROBABILITY_MODEL_VERSION,
      expected_goals: null,
      predictions: [],
      warning:
        "Model withheld: comparable attacking or defensive rate evidence is missing.",
    };
  }

  const homeLambda = clampLambda((homeAttack + awayDefence) / 2);
  const awayLambda = clampLambda((awayAttack + homeDefence) / 2);
  const cells: Array<{ home: number; away: number; probability: number }> = [];
  let coveredMass = 0;

  for (let home = 0; home <= 10; home += 1) {
    for (let away = 0; away <= 10; away += 1) {
      const cellProbability = poisson(home, homeLambda) * poisson(away, awayLambda);
      coveredMass += cellProbability;
      cells.push({ home, away, probability: cellProbability });
    }
  }

  const totals = {
    homeWin: 0,
    draw: 0,
    awayWin: 0,
    over15: 0,
    over25: 0,
    under35: 0,
    bttsYes: 0,
  };

  for (const cell of cells) {
    const probability = cell.probability / coveredMass;
    const totalGoals = cell.home + cell.away;
    if (cell.home > cell.away) totals.homeWin += probability;
    else if (cell.home === cell.away) totals.draw += probability;
    else totals.awayWin += probability;
    if (totalGoals >= 2) totals.over15 += probability;
    if (totalGoals >= 3) totals.over25 += probability;
    if (totalGoals <= 3) totals.under35 += probability;
    if (cell.home > 0 && cell.away > 0) totals.bttsYes += probability;
  }

  const confidence = Math.min(
    research.data_quality,
    research.home_team.confidence ?? research.data_quality,
    research.away_team.confidence ?? research.data_quality,
  );

  return {
    model_version: PROBABILITY_MODEL_VERSION,
    expected_goals: {
      home: round(homeLambda, 3),
      away: round(awayLambda, 3),
    },
    predictions: [
      prediction("1X2", "Home win", totals.homeWin, confidence),
      prediction("1X2", "Draw", totals.draw, confidence),
      prediction("1X2", "Away win", totals.awayWin, confidence),
      prediction("Total goals", "Over 1.5", totals.over15, confidence),
      prediction("Total goals", "Over 2.5", totals.over25, confidence),
      prediction("Total goals", "Under 3.5", totals.under35, confidence),
      prediction("BTTS", "Yes", totals.bttsYes, confidence),
      prediction("BTTS", "No", 1 - totals.bttsYes, confidence),
    ],
    warning:
      "V0.2 evidence-conditioned Poisson model; not calibrated against an out-of-sample market benchmark.",
  };
}

