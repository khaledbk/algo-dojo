import assert from "node:assert/strict";
import test from "node:test";
import { buildAllTopics } from "@/app/catalog/topics";
import { groupAlgorithmTopicsByCategory } from "@/app/shell/main";
import { ALGORITHM_TOPIC_CATEGORY, TOPIC_GROUP } from "@/app/types/topic";

test("algorithm topics are bucketed by source category for the menu", () => {
  const algorithmTopics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.algorithms,
  );
  const practiceTopic = algorithmTopics.find(
    (topic) => topic.key === "practice-is-palindrome",
  );
  const practiceTemplate = algorithmTopics.find(
    (topic) => topic.key === "practice-sliding-window-template",
  );
  const measuredTopic = algorithmTopics.find(
    (topic) => topic.key === "bubble-sort",
  );
  const comparisonTopic = algorithmTopics.find(
    (topic) => topic.key === "compare-all-sorts",
  );

  const grouped = groupAlgorithmTopicsByCategory(algorithmTopics);
  const practiceKeys = (
    grouped.get(ALGORITHM_TOPIC_CATEGORY.practice) ?? []
  ).map((topic) => topic.key);
  const measuredKeys = (
    grouped.get(ALGORITHM_TOPIC_CATEGORY.measured) ?? []
  ).map((topic) => topic.key);

  assert.equal(
    practiceTopic?.algorithmCategory,
    ALGORITHM_TOPIC_CATEGORY.practice,
  );
  assert.equal(
    practiceTemplate?.algorithmCategory,
    ALGORITHM_TOPIC_CATEGORY.practice,
  );
  assert.equal(
    measuredTopic?.algorithmCategory,
    ALGORITHM_TOPIC_CATEGORY.measured,
  );
  assert.equal(
    comparisonTopic?.algorithmCategory,
    ALGORITHM_TOPIC_CATEGORY.measured,
  );
  assert.ok(practiceKeys.includes("practice-is-palindrome"));
  assert.ok(practiceKeys.includes("practice-sliding-window-template"));
  assert.ok(measuredKeys.includes("bubble-sort"));
  assert.ok(measuredKeys.includes("compare-all-sorts"));
});
