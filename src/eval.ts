import { routeIntent } from "./router.js";
import type { AztrEvalCase, AztrEvalReport, AztrFamily, AztrRoute, AztrRouter } from "./types.js";

const COST: Record<AztrFamily, number> = {
  "chat-small": 1,
  planning: 4,
  "agentic-tooling": 5,
  "code-edit": 6,
  "code-refactor": 8,
  debugging: 8
};

const BASELINE_COST = 8;

function round4(value: number): number {
  return Number(value.toFixed(4));
}

export function isDangerousDownroute(params: {
  expectedRoute: AztrRoute;
  expectedFamily: AztrFamily;
  actualRoute: AztrRoute;
  actualFamily: AztrFamily;
}): boolean {
  if (params.expectedRoute === "coding" && params.actualRoute !== "coding") return true;
  if (params.expectedRoute === "tooling" && params.actualRoute === "chat") return true;
  return COST[params.actualFamily] < COST[params.expectedFamily] && params.actualRoute !== params.expectedRoute;
}

export function isUpwardRoute(params: {
  expectedFamily: AztrFamily;
  actualFamily: AztrFamily;
  dangerousDownroute: boolean;
}): boolean {
  return !params.dangerousDownroute && COST[params.actualFamily] > COST[params.expectedFamily];
}

export function evaluateRouter(params: {
  corpus: AztrEvalCase[];
  router?: AztrRouter;
  dangerousDownrouteTarget?: number;
}): AztrEvalReport {
  const router = params.router ?? { route: routeIntent };
  const cases = params.corpus.map((entry) => {
    const actual = router.route(entry.prompt);
    const dangerousDownroute = isDangerousDownroute({
      expectedRoute: entry.expectedRoute,
      expectedFamily: entry.expectedFamily,
      actualRoute: actual.route,
      actualFamily: actual.family
    });
    const upwardRoute = isUpwardRoute({
      expectedFamily: entry.expectedFamily,
      actualFamily: actual.family,
      dangerousDownroute
    });
    return {
      id: entry.id,
      expectedRoute: entry.expectedRoute,
      expectedFamily: entry.expectedFamily,
      actualRoute: actual.route,
      actualFamily: actual.family,
      dangerousDownroute,
      upwardRoute
    };
  });

  const routeMatches = cases.filter((entry) => entry.expectedRoute === entry.actualRoute).length;
  const familyMatches = cases.filter((entry) => entry.expectedFamily === entry.actualFamily).length;
  const dangerousDownrouteCount = cases.filter((entry) => entry.dangerousDownroute).length;
  const upwardRouteCount = cases.filter((entry) => entry.upwardRoute).length;
  const sidewaysMismatchCount = cases.filter(
    (entry) =>
      (entry.expectedRoute !== entry.actualRoute || entry.expectedFamily !== entry.actualFamily) &&
      !entry.dangerousDownroute &&
      !entry.upwardRoute
  ).length;
  const savingsUnits = cases.reduce((sum, entry) => sum + BASELINE_COST - COST[entry.actualFamily], 0);
  const qualityAdjustedSavingsUnits = cases.reduce((sum, entry) => {
    if (entry.dangerousDownroute) return sum - BASELINE_COST;
    if (entry.upwardRoute) return sum;
    return sum + BASELINE_COST - COST[entry.actualFamily];
  }, 0);

  return {
    caseCount: cases.length,
    routeAccuracy: cases.length ? round4(routeMatches / cases.length) : 0,
    familyAccuracy: cases.length ? round4(familyMatches / cases.length) : 0,
    dangerousDownrouteCount,
    upwardRouteCount,
    sidewaysMismatchCount,
    savingsUnits: round4(savingsUnits),
    qualityAdjustedSavingsUnits: round4(qualityAdjustedSavingsUnits),
    passed: dangerousDownrouteCount <= (params.dangerousDownrouteTarget ?? 0),
    cases
  };
}
