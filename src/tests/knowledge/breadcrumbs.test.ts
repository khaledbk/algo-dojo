import assert from "node:assert/strict";
import test from "node:test";
import { resolveAutoLaunchBreadcrumbLabel } from "@/app/shell/main";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";

const buildTopic = (overrides: Partial<Topic>): Topic => {
  return {
    key: "topic-key",
    label: "Backend",
    group: TOPIC_GROUP.algorithms,
    description: "A topic used for breadcrumb tests.",
    modes: [],
    ...overrides,
  };
};

test("knowledge quiz and assessment auto-launch breadcrumbs use Topics", () => {
  const knowledgeTopic = buildTopic({ group: TOPIC_GROUP.knowledge });

  assert.equal(
    resolveAutoLaunchBreadcrumbLabel({
      topic: knowledgeTopic,
      adapter: { mode: LEARNING_MODE.quiz, run: async () => "back" },
    }),
    "Topics",
  );

  assert.equal(
    resolveAutoLaunchBreadcrumbLabel({
      topic: knowledgeTopic,
      adapter: { mode: LEARNING_MODE.assessment, run: async () => "back" },
    }),
    "Topics",
  );
});

test("non-knowledge auto-launch breadcrumbs keep the mode label", () => {
  const algorithmTopic = buildTopic({ group: TOPIC_GROUP.algorithms });

  assert.equal(
    resolveAutoLaunchBreadcrumbLabel({
      topic: algorithmTopic,
      adapter: { mode: LEARNING_MODE.run, run: async () => "back" },
    }),
    "Run",
  );
});
