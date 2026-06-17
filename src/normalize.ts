import type { AztrLanguage } from "./types.js";

const HUNGARIAN_MARKERS = /\b(?:hogy|nem|kell|csak|kerlek|javits|javit|modosits|futtass|nezd|terv|magyaraz|hibat|kodot)\b/u;
const ENGLISH_MARKERS = /\b(?:the|and|what|does|mean|please|fix|run|check|create|edit|explain|plan|without)\b/u;

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/don't/gu, "dont")
    .replace(/[^\p{L}\p{N}\s_,.!?;:/\\-]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

export function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(/\s+/u)
    .filter((token) => token.length >= 2);
}

export function detectLanguage(value: string): AztrLanguage {
  const normalized = normalizeText(value);
  const hu = HUNGARIAN_MARKERS.test(normalized);
  const en = ENGLISH_MARKERS.test(normalized);
  if (hu && en) return "mixed";
  if (hu) return "hu";
  if (en) return "en";
  return "unknown";
}
