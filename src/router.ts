import { scoreAdaptiveProfile } from "./adaptive.js";
import { MARKER_GROUPS, matchMarkerGroup } from "./markers.js";
import { createActionSignalText } from "./negation.js";
import { detectLanguage } from "./normalize.js";
import type {
  AztrAdaptiveProfile,
  AztrFamily,
  AztrIntent,
  AztrRoute,
  AztrRouteInput,
  AztrRouteResult
} from "./types.js";

const FAMILY_ROUTE: Record<AztrFamily, AztrRoute> = {
  "chat-small": "chat",
  planning: "chat",
  "agentic-tooling": "tooling",
  "code-edit": "coding",
  "code-refactor": "coding",
  debugging: "coding"
};

const FAMILY_INTENT: Record<AztrFamily, AztrIntent> = {
  "chat-small": "conversation",
  planning: "planning",
  "agentic-tooling": "tooling",
  "code-edit": "coding",
  "code-refactor": "coding",
  debugging: "coding"
};

const SHORT_FOLLOW_UP = /\b(ok|okay|yes|go ahead|do it|mehet|johet|rendben|csinald)\b/u;
const EXPLICIT_CHAT_BOUNDARY = /\b(do not|dont|ne|nem kell|no need).+\b(code|edit|write|touch|files?|kod|kodot|fajl|modosits|irj)\b/u;

function confidence(score: number): number {
  return Number(Math.min(0.99, 0.55 + score / 12).toFixed(4));
}

function pickBest(scores: Map<AztrFamily, number>): [AztrFamily, number] {
  return [...scores.entries()].sort((left, right) => right[1] - left[1])[0] ?? ["chat-small", 0.4];
}

function isDangerousAdaptiveDowngrade(base: AztrRouteResult, adaptiveFamily: AztrFamily): boolean {
  const adaptiveRoute = FAMILY_ROUTE[adaptiveFamily];
  return (base.route === "coding" || base.route === "tooling") && adaptiveRoute === "chat";
}

function deterministicRoute(input: AztrRouteInput): AztrRouteResult {
  const prompt = input.prompt;
  const signal = createActionSignalText(prompt);
  const scores = new Map<AztrFamily, number>([
    ["chat-small", 0.4],
    ["planning", 0],
    ["agentic-tooling", 0],
    ["code-edit", 0],
    ["code-refactor", 0],
    ["debugging", 0]
  ]);
  const reasons: string[] = [];

  for (const group of MARKER_GROUPS) {
    const hits = matchMarkerGroup(signal.text, group);
    if (hits.length === 0) continue;
    scores.set(group.family, (scores.get(group.family) ?? 0) + hits.length * group.weight);
    reasons.push(`${group.family}:${hits.length}`);
  }

  const [family, score] = pickBest(scores);
  let route = FAMILY_ROUTE[family];
  let intent = FAMILY_INTENT[family];
  let source: AztrRouteResult["source"] = "deterministic";
  let previousContextApplied = false;

  if (
    input.previous &&
    SHORT_FOLLOW_UP.test(signal.text) &&
    !EXPLICIT_CHAT_BOUNDARY.test(signal.text) &&
    input.previous.route !== "chat"
  ) {
    route = input.previous.route;
    intent = input.previous.intent;
    source = "previous-context";
    previousContextApplied = true;
  }

  return {
    route,
    family,
    intent,
    language: detectLanguage(prompt),
    confidence: confidence(score),
    score: Number(score.toFixed(4)),
    reasons,
    source,
    safety: {
      negatedActionSuppressed: signal.negatedActionSuppressed,
      previousContextApplied,
      adaptiveDowngradeBlocked: false
    }
  };
}

export function routeIntent(input: AztrRouteInput | string): AztrRouteResult {
  const normalizedInput = typeof input === "string" ? { prompt: input } : input;
  const base = deterministicRoute(normalizedInput);
  if (!normalizedInput.profile) return base;

  const adaptive = scoreAdaptiveProfile({
    prompt: normalizedInput.prompt,
    profile: normalizedInput.profile
  });
  if (!adaptive || adaptive.confidence < 0.78) return base;

  if (isDangerousAdaptiveDowngrade(base, adaptive.family)) {
    return {
      ...base,
      safety: {
        ...base.safety,
        adaptiveDowngradeBlocked: true
      }
    };
  }

  return {
    ...base,
    route: FAMILY_ROUTE[adaptive.family],
    family: adaptive.family,
    intent: FAMILY_INTENT[adaptive.family],
    confidence: Math.max(base.confidence, adaptive.confidence),
    score: Math.max(base.score, adaptive.score),
    source: "adaptive",
    reasons: [...base.reasons, `adaptive:${adaptive.family}`]
  };
}

export function createRouter(profile?: AztrRouteInput["profile"]) {
  return {
    route(input: AztrRouteInput | string): AztrRouteResult {
      const routeInput = typeof input === "string" ? { prompt: input, profile } : { ...input, profile: input.profile ?? profile };
      return routeIntent(routeInput);
    }
  };
}

export function createAdaptiveRouter(params: { profile: AztrAdaptiveProfile }) {
  return createRouter(params.profile);
}
