import { tokenize } from "./normalize.js";
import type { AztrAdaptiveProfile, AztrFamily, AztrTrainingExample } from "./types.js";

const FAMILIES: AztrFamily[] = [
  "chat-small",
  "planning",
  "agentic-tooling",
  "code-edit",
  "code-refactor",
  "debugging"
];

function normalizeVector(vector: Record<string, number>): Record<string, number> {
  const norm = Math.sqrt(Object.values(vector).reduce((sum, value) => sum + value * value, 0));
  if (norm === 0) return vector;
  return Object.fromEntries(Object.entries(vector).map(([key, value]) => [key, value / norm]));
}

function cosine(left: Record<string, number>, right: Record<string, number>): number {
  let score = 0;
  for (const [key, value] of Object.entries(left)) {
    score += value * (right[key] ?? 0);
  }
  return score;
}

export function buildAdaptiveProfile(params: {
  examples: AztrTrainingExample[];
  createdAt?: string;
}): AztrAdaptiveProfile {
  const centroids = Object.fromEntries(FAMILIES.map((family) => [family, {}])) as Record<AztrFamily, Record<string, number>>;
  let exampleCount = 0;

  for (const example of params.examples) {
    if (example.reviewed === false) continue;
    exampleCount += 1;
    const vector = centroids[example.expectedFamily];
    for (const token of tokenize(example.prompt)) {
      vector[token] = (vector[token] ?? 0) + 1;
    }
  }

  for (const family of FAMILIES) {
    centroids[family] = normalizeVector(centroids[family]);
  }

  return {
    version: "aztr-adaptive-profile/v1",
    createdAt: params.createdAt ?? new Date().toISOString(),
    exampleCount,
    centroids
  };
}

export function scoreAdaptiveProfile(params: {
  prompt: string;
  profile: AztrAdaptiveProfile;
}): { family: AztrFamily; score: number; confidence: number } | null {
  const vector = normalizeVector(
    Object.fromEntries(tokenize(params.prompt).map((token) => [token, 1]))
  );
  const ranked = Object.entries(params.profile.centroids)
    .map(([family, centroid]) => ({
      family: family as AztrFamily,
      score: cosine(vector, centroid)
    }))
    .sort((left, right) => right.score - left.score);

  const best = ranked[0];
  const second = ranked[1];
  if (!best || best.score <= 0) return null;
  const margin = best.score - (second?.score ?? 0);

  return {
    family: best.family,
    score: Number(best.score.toFixed(4)),
    confidence: Number(Math.min(0.98, 0.6 + best.score * 0.25 + margin * 0.4).toFixed(4))
  };
}
