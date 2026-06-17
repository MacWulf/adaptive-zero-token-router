import type { AztrFamily, AztrRoute } from "./types.js";

export interface MarkerGroup {
  route: AztrRoute;
  family: AztrFamily;
  markers: RegExp[];
  weight: number;
}

export const MARKER_GROUPS: MarkerGroup[] = [
  {
    route: "chat",
    family: "chat-small",
    weight: 1.2,
    markers: [
      /\b(reply|answer|tell me|what is|what does|mean|explain|plain words)\b/u,
      /\b(valaszolj|mondd el|mit jelent|mi az|magyarazd|roviden)\b/u
    ]
  },
  {
    route: "chat",
    family: "planning",
    weight: 2.2,
    markers: [
      /\b(plan|strategy|roadmap|break.+phases|no implementation|without implementation)\b/u,
      /\b(terv|tervezz|gondoljuk at|lepesek|megkozelites|ne fejlessz)\b/u
    ]
  },
  {
    route: "tooling",
    family: "agentic-tooling",
    weight: 4,
    markers: [
      /\b(run|execute|check|inspect|search|read|open|look at|verify|logs?|terminal|command|browser)\b/u,
      /\b(futtass|futtasd|nezd|nezz|ellenoriz|keress|olvasd|nyisd|log|terminal|parancs)\b/u
    ]
  },
  {
    route: "coding",
    family: "code-edit",
    weight: 3.1,
    markers: [
      /\b(fix|edit|change|modify|implement|create|add|update|patch|write code)\b/u,
      /\b(javits|javit|modosits|modosit|valosits|kodol|hozz letre|hozd letre|ird)\b/u
    ]
  },
  {
    route: "coding",
    family: "code-refactor",
    weight: 3.5,
    markers: [
      /\b(refactor|split.+files|clean up architecture|extract module|restructure)\b/u,
      /\b(refaktoral|szedd szet|kulon fajl|architektura|atalakit)\b/u
    ]
  },
  {
    route: "coding",
    family: "debugging",
    weight: 3.4,
    markers: [
      /\b(debug|bug|failing|broken|error|stack trace|regression|timeout)\b/u,
      /\b(hiba|hibat|bug|elromlott|nem mukodik|regresszio|lefagy|timeout)\b/u
    ]
  }
];

export function matchMarkerGroup(text: string, group: MarkerGroup): string[] {
  return group.markers
    .filter((marker) => marker.test(text))
    .map((marker) => marker.source);
}
