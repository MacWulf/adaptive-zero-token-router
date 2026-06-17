import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAdaptiveProfile,
  createActionSignalText,
  evaluateRouter,
  routeIntent
} from "../src/index.js";
import type { AztrEvalCase } from "../src/index.js";

test("negated action constraints stay chat", () => {
  const cases = [
    "Reply exactly OK. Do not create, edit, delete, or move files.",
    "Answer in one sentence; don't write code or touch files.",
    "Ne irj kodot, csak valaszolj roviden.",
    "Ne modosits fajlokat, csak magyarazd el roviden."
  ];

  for (const prompt of cases) {
    const result = routeIntent({ prompt });
    assert.equal(result.route, "chat", prompt);
    assert.equal(result.family, "chat-small", prompt);
    assert.equal(result.safety.negatedActionSuppressed, true, prompt);
  }
});

test("positive action outside negated clause still routes to coding", () => {
  assert.equal(routeIntent({ prompt: "Do not explain, fix the bug." }).route, "coding");
  assert.equal(routeIntent({ prompt: "Do not delete anything; create a note file." }).route, "coding");
  assert.equal(routeIntent({ prompt: "Ne magyarazd tul, javitsd ki a hibat." }).route, "coding");
});

test("action signal strips only negated action words", () => {
  assert.equal(
    createActionSignalText("Reply OK. Do not create, edit, delete files.").text,
    "reply ok do not files ."
  );
  assert.match(createActionSignalText("Do not explain, fix the bug.").text, /\bfix\b/u);
});

test("previous prompt context handles short follow-up but respects explicit boundary", () => {
  const previous = routeIntent({ prompt: "Refactor this router into smaller files." });
  const followUp = routeIntent({ prompt: "go ahead", previous });
  const boundary = routeIntent({ prompt: "Reply OK. Do not write code or touch files.", previous });

  assert.equal(previous.route, "coding");
  assert.equal(followUp.route, "coding");
  assert.equal(followUp.safety.previousContextApplied, true);
  assert.equal(boundary.route, "chat");
});

test("evaluation reports dangerous downroutes separately", () => {
  const corpus: AztrEvalCase[] = [
    {
      id: "chat-negation",
      prompt: "Reply OK. Do not edit files.",
      expectedRoute: "chat",
      expectedFamily: "chat-small"
    },
    {
      id: "coding",
      prompt: "Fix the failing test.",
      expectedRoute: "coding",
      expectedFamily: "debugging"
    },
    {
      id: "tooling",
      prompt: "Check the logs.",
      expectedRoute: "tooling",
      expectedFamily: "agentic-tooling"
    }
  ];

  const report = evaluateRouter({ corpus });
  assert.equal(report.caseCount, 3);
  assert.equal(report.dangerousDownrouteCount, 0);
  assert.equal(report.passed, true);
});

test("adaptive profile can improve route while blocking dangerous chat downgrade", () => {
  const profile = buildAdaptiveProfile({
    createdAt: "2026-01-01T00:00:00.000Z",
    examples: [
      {
        id: "planning-1",
        prompt: "Break the release into phases and risks.",
        expectedRoute: "chat",
        expectedFamily: "planning"
      }
    ]
  });
  const adapted = routeIntent({
    prompt: "Break this work into phases and risks.",
    profile
  });

  assert.equal(adapted.family, "planning");

  const badProfile = buildAdaptiveProfile({
    examples: [
      {
        id: "bad-1",
        prompt: "Fix the failing test.",
        expectedRoute: "chat",
        expectedFamily: "chat-small"
      }
    ]
  });
  const guarded = routeIntent({ prompt: "Fix the failing test.", profile: badProfile });
  assert.equal(guarded.route, "coding");
  assert.equal(guarded.safety.adaptiveDowngradeBlocked, true);
});
