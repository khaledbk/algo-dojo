import assert from "node:assert/strict";
import test from "node:test";

import { buildAllTopics } from "@/app/catalog/topics";
import { LEARNING_MODE, TOPIC_GROUP } from "@/app/types/topic";
import { loadAllChallengeManifests } from "@/challenges/registry";

test("challenge topics mirror the catalog-backed manifest registry", () => {
  const manifests = loadAllChallengeManifests();
  const challengeTopics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.challenges,
  );

  assert.equal(challengeTopics.length, manifests.length);
  assert.ok(challengeTopics.every((topic) => topic.modes.length === 1));
  assert.ok(
    challengeTopics.every((topic) => {
      return topic.modes[0]?.mode === LEARNING_MODE.challenge;
    }),
  );
  assert.ok(challengeTopics.some((topic) => topic.category === "Two Pointers"));
});
