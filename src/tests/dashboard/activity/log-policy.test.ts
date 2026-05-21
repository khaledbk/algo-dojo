import assert from "node:assert/strict";
import test from "node:test";
import {
  shouldKeepDashboardActivityLogVisible,
  shouldShowDashboardActivityLog,
} from "@/app/dashboard/shared/activityLogPolicy";
import { LEARNING_MODE } from "@/app/types/topic";

test("dashboard activity log stays visible for browsing and knowledge-style learning modes", () => {
  assert.equal(shouldKeepDashboardActivityLogVisible(undefined), true);
  assert.equal(shouldKeepDashboardActivityLogVisible(LEARNING_MODE.quiz), true);
  assert.equal(
    shouldKeepDashboardActivityLogVisible(LEARNING_MODE.assessment),
    true,
  );
  assert.equal(
    shouldKeepDashboardActivityLogVisible(LEARNING_MODE.challenge),
    true,
  );
  assert.equal(shouldKeepDashboardActivityLogVisible(LEARNING_MODE.exam), true);
});

test("dashboard activity log hides for read, run, trace, and benchmark learning modes", () => {
  assert.equal(
    shouldKeepDashboardActivityLogVisible(LEARNING_MODE.read),
    false,
  );
  assert.equal(shouldKeepDashboardActivityLogVisible(LEARNING_MODE.run), false);
  assert.equal(
    shouldKeepDashboardActivityLogVisible(LEARNING_MODE.trace),
    false,
  );
  assert.equal(
    shouldKeepDashboardActivityLogVisible(LEARNING_MODE.benchmark),
    false,
  );
});

test("dashboard activity log always hides in chart and confirm modes", () => {
  assert.equal(
    shouldShowDashboardActivityLog({
      activeMode: "chart",
      activeLearningMode: LEARNING_MODE.quiz,
    }),
    false,
  );
  assert.equal(
    shouldShowDashboardActivityLog({
      activeMode: "confirm",
      activeLearningMode: LEARNING_MODE.assessment,
    }),
    false,
  );
});
