import assert from "node:assert/strict";
import test from "node:test";
import { buildAllTopics } from "@/app/catalog/topics";
import { EXAM_PRESETS } from "@/app/flows/modes/exam";
import { LEARNING_MODE, TOPIC_GROUP } from "@/app/types/topic";
import { loadContentRepository } from "@/content/repository";
import { loadAllChallengeManifests } from "@/challenges/registry";

test("scoreboard topics publish quiz, assessment, challenge, and exam entries", () => {
  const repository = loadContentRepository();
  const challengeManifests = loadAllChallengeManifests();
  const scoreboardTopics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.scoreboard,
  );
  const expectedCount =
    1 +
    repository.quizModules.length +
    repository.assessmentModules.length +
    challengeManifests.length +
    EXAM_PRESETS.length;

  assert.equal(scoreboardTopics.length, expectedCount);
  assert.ok(scoreboardTopics.every((topic) => topic.modes.length === 1));
  assert.ok(
    scoreboardTopics.every((topic) => {
      return topic.modes[0]?.mode === LEARNING_MODE.scoreboard;
    }),
  );
  assert.ok(scoreboardTopics.some((topic) => topic.category === "Quiz"));
  assert.ok(scoreboardTopics.some((topic) => topic.category === "Assessment"));
  assert.ok(scoreboardTopics.some((topic) => topic.category === "Challenges"));
  assert.ok(scoreboardTopics.some((topic) => topic.category === "Exams"));
});
