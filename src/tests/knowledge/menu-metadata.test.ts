import assert from "node:assert/strict";
import test from "node:test";
import type { QuizModule, AssessmentModule } from "@/content/types";
import { buildQuizDemoDetails } from "@/app/flows/knowledge/quiz";
import { buildAssessmentDemoDetails } from "@/app/flows/knowledge/assessment";

test("quiz demo details surface the module description instead of internal keys", () => {
  const module: QuizModule = {
    kind: "qcm",
    moduleKey: "ai-evaluation",
    topic: "AI",
    moduleLabel: "AI Evaluation",
    description:
      "Golden sets, judge bias, drift monitoring, and eval strategy.",
    version: 2,
    passingScore: 60,
    questions: [
      {
        id: "ai-eval-golden-set",
        prompt: "What is a golden set?",
        level: "easy",
        score: 5,
        type: "multiple-choice",
        explanation: "A curated regression set.",
        answers: [
          { id: "a", label: "A regression baseline", isCorrect: true },
          { id: "b", label: "A model alias", isCorrect: false },
        ],
      },
    ],
  };

  const details = buildQuizDemoDetails(module);

  assert.equal(details[0], module.description);
  assert.ok(details.every((line) => !line.includes(module.moduleKey)));
});

test("assessment demo details surface the module description instead of internal keys", () => {
  const module: AssessmentModule = {
    kind: "assessment",
    moduleKey: "ddd",
    topic: "DDD",
    moduleLabel: "DDD Fundamentals",
    description: "Bounded contexts, aggregates, and integration boundaries.",
    version: 2,
    maxAttempts: 3,
    passingScore: 28,
    questions: [
      {
        id: "ddd-ubiquitous-language",
        prompt: "What is the Ubiquitous Language?",
        level: "mid",
        score: 7,
        referenceAnswer:
          "A shared vocabulary between domain experts and developers.",
        gradingRubric: ["Defines the shared vocabulary correctly."],
      },
    ],
  };

  const details = buildAssessmentDemoDetails(module);

  assert.equal(details[0], module.description);
  assert.ok(details.every((line) => !line.includes(module.moduleKey)));
});
