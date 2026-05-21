import assert from "node:assert/strict";
import test from "node:test";

import { buildAllTopics } from "@/app/catalog/topics";
import { loadContentRepository } from "@/content/repository";
import { LEARNING_MODE, TOPIC_GROUP } from "@/app/types/topic";

test("knowledge topics group quiz and assessment modules by authored topic", () => {
  const repository = loadContentRepository();
  const knowledgeTopics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.knowledge,
  );

  const expectedTopicCount =
    new Set(repository.quizModules.map((module) => `quiz:${module.topic}`))
      .size +
    new Set(
      repository.assessmentModules.map(
        (module) => `assessment:${module.topic}`,
      ),
    ).size;

  assert.equal(knowledgeTopics.length, expectedTopicCount);
  assert.ok(knowledgeTopics.every((topic) => topic.modes.length === 1));
  assert.ok(
    knowledgeTopics.every((topic) => {
      return (
        topic.modes[0]?.mode === LEARNING_MODE.quiz ||
        topic.modes[0]?.mode === LEARNING_MODE.assessment
      );
    }),
  );
});
