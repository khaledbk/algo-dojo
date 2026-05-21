import assert from "node:assert/strict";
import test from "node:test";
import { buildAllTopics } from "@/app/catalog/topics";
import { LEARNING_MODE } from "@/app/types/topic";

test("practice topics come from the catalog and keep the combined read-plus-run behavior", () => {
  const topics = buildAllTopics();

  const isPalindrome = topics.find(
    (topic) => topic.key === "practice-is-palindrome",
  );
  const knapsack = topics.find((topic) => topic.key === "practice-knapsack-01");
  const editDistance = topics.find(
    (topic) => topic.key === "practice-edit-distance",
  );
  const slidingWindowTemplate = topics.find(
    (topic) => topic.key === "practice-sliding-window-template",
  );

  assert.deepEqual(
    isPalindrome?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.run],
  );
  assert.deepEqual(
    knapsack?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.run],
  );
  assert.deepEqual(
    editDistance?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.run],
  );
  assert.deepEqual(
    slidingWindowTemplate?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.read],
  );
});
