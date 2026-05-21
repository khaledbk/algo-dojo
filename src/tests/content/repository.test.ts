import assert from "node:assert/strict";
import test from "node:test";

import { loadContentRepository } from "@/content/repository";

test("content repository loads the new assessment learning modules", () => {
  const repository = loadContentRepository();
  const assessmentKeys = new Set(
    repository.assessmentModules.map((module) => module.moduleKey),
  );

  assert.ok(assessmentKeys.has("dynamic-programming"));
  assert.ok(assessmentKeys.has("algorithm-thinking"));
  assert.ok(assessmentKeys.has("data-structures"));
  assert.ok(assessmentKeys.has("high-frequency-patterns"));
  assert.ok(repository.quizModules.every((module) => module.topic.length > 0));
  assert.ok(
    repository.assessmentModules.every((module) => module.topic.length > 0),
  );
  assert.equal(
    repository.summary.assessmentModuleCount,
    repository.assessmentModules.length,
  );
  assert.equal(
    repository.summary.assessmentQuestionCount,
    repository.assessmentModules.reduce((total, module) => {
      return total + module.questions.length;
    }, 0),
  );
});
