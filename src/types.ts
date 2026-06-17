export type AztrRoute = "chat" | "tooling" | "coding";

export type AztrFamily =
  | "chat-small"
  | "planning"
  | "agentic-tooling"
  | "code-edit"
  | "code-refactor"
  | "debugging";

export type AztrIntent = "conversation" | "planning" | "tooling" | "coding";

export type AztrLanguage = "en" | "hu" | "mixed" | "unknown";

export interface AztrRouteResult {
  route: AztrRoute;
  family: AztrFamily;
  intent: AztrIntent;
  language: AztrLanguage;
  confidence: number;
  score: number;
  reasons: string[];
  source: "deterministic" | "adaptive" | "previous-context";
  safety: {
    negatedActionSuppressed: boolean;
    previousContextApplied: boolean;
    adaptiveDowngradeBlocked: boolean;
  };
}

export interface AztrRouteInput {
  prompt: string;
  previous?: AztrRouteResult | null;
  profile?: AztrAdaptiveProfile | null;
}

export interface AztrTrainingExample {
  id: string;
  prompt: string;
  expectedRoute: AztrRoute;
  expectedFamily: AztrFamily;
  reviewed?: boolean;
}

export interface AztrAdaptiveProfile {
  version: "aztr-adaptive-profile/v1";
  createdAt: string;
  exampleCount: number;
  centroids: Record<AztrFamily, Record<string, number>>;
}

export interface AztrEvalCase extends AztrTrainingExample {}

export interface AztrEvalReport {
  caseCount: number;
  routeAccuracy: number;
  familyAccuracy: number;
  dangerousDownrouteCount: number;
  upwardRouteCount: number;
  sidewaysMismatchCount: number;
  savingsUnits: number;
  qualityAdjustedSavingsUnits: number;
  passed: boolean;
  cases: Array<{
    id: string;
    expectedRoute: AztrRoute;
    expectedFamily: AztrFamily;
    actualRoute: AztrRoute;
    actualFamily: AztrFamily;
    dangerousDownroute: boolean;
    upwardRoute: boolean;
  }>;
}

export interface AztrRouter {
  route(input: AztrRouteInput | string): AztrRouteResult;
}
