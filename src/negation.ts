import { normalizeText } from "./normalize.js";

const NEGATION_PATTERN =
  /\b(?:do\s+not|dont|don\s+t|no\s+need\s+to|without|ne|nem\s+kell|ne\s+kelljen)\b/u;

const ACTION_TOKEN_PATTERN =
  /\b(?:add|change|check|code|create|delete|edit|execute|explain|fix|implement|inspect|modify|move|open|patch|read|refactor|remove|run|search|touch|update|write|ellenoriz\p{L}*|futtass\p{L}*|futtat\p{L}*|hozz\s+letre|hozd\s+letre|indit\p{L}*|irj|ird|javits\p{L}*|javit\p{L}*|keres\p{L}*|kodol\p{L}*|magyarazd\p{L}*|magyaraz\p{L}*|modosits\p{L}*|modosit\p{L}*|nyisd|olvas\p{L}*|refaktoral\p{L}*|torol\p{L}*|valosits\p{L}*)\b/gu;

const LIST_NEGATED_ACTION_PATTERN =
  /\b(?:add|change|check|code|create|delete|edit|execute|fix|implement|inspect|modify|move|open|patch|read|refactor|remove|run|search|touch|update|write|ellenoriz\p{L}*|futtass\p{L}*|futtat\p{L}*|hozz\s+letre|hozd\s+letre|indit\p{L}*|irj|ird|javits\p{L}*|javit\p{L}*|keres\p{L}*|kodol\p{L}*|modosits\p{L}*|modosit\p{L}*|nyisd|olvas\p{L}*|refaktoral\p{L}*|torol\p{L}*|valosits\p{L}*)\b/u;

function normalizeWithClauseBoundaries(value: string): string {
  return normalizeText(value)
    .replace(/[.!?;:]/gu, " . ")
    .replace(/\b(?:but|hanem|viszont|except)\b/gu, " . ")
    .replace(/\s+/gu, " ")
    .trim();
}

function hasActionToken(value: string): boolean {
  ACTION_TOKEN_PATTERN.lastIndex = 0;
  return ACTION_TOKEN_PATTERN.test(value);
}

function startsNegatedActionList(value: string): boolean {
  return LIST_NEGATED_ACTION_PATTERN.test(value);
}

function removeNegatedActionsFromClause(clause: string): string {
  if (!NEGATION_PATTERN.test(clause)) return clause;

  let negatedActionList = false;
  return clause
    .split(/\s*,\s*/u)
    .map((part) => {
      const negationMatch = NEGATION_PATTERN.exec(part);
      if (negationMatch?.index !== undefined) {
        const beforeNegation = part.slice(0, negationMatch.index);
        const afterNegation = part.slice(negationMatch.index);
        const hasNegatedAction = hasActionToken(afterNegation);
        negatedActionList = hasNegatedAction && startsNegatedActionList(afterNegation);
        return hasNegatedAction
          ? `${beforeNegation} ${afterNegation.replace(ACTION_TOKEN_PATTERN, " ")}`
          : part;
      }

      const shouldMask = negatedActionList && hasActionToken(part);
      negatedActionList = shouldMask;
      return shouldMask ? part.replace(ACTION_TOKEN_PATTERN, " ") : part;
    })
    .join(" ");
}

export function createActionSignalText(value: string): {
  text: string;
  negatedActionSuppressed: boolean;
} {
  const normalized = normalizeWithClauseBoundaries(value);
  const text = normalized
    .split(/\s+\.\s+/u)
    .map(removeNegatedActionsFromClause)
    .join(" ")
    .replace(/\s+/gu, " ")
    .trim();

  return {
    text,
    negatedActionSuppressed: text !== normalized
  };
}
