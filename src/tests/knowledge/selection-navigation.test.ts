import assert from "node:assert/strict";
import test from "node:test";
import { buildQuizQuestionSelectionNavigation } from "@/app/flows/knowledge/quiz";

test("quiz question selection preserves the session side pane instead of repainting duplicate details", () => {
  const navigation = buildQuizQuestionSelectionNavigation({
    moduleLabel: "Performance and Latency",
    level: "easy",
    score: 5,
  });

  assert.equal(navigation.backLabel, "Quit this session");
  assert.equal(navigation.preserveSidePane, true);
  assert.deepEqual(navigation.headerNote, [
    "Module: Performance and Latency",
    "Level: easy | Score: 5",
  ]);
});
