import assert from "node:assert/strict";
import test from "node:test";
import { getInitialSnapshot } from "xstate";
import {
  appWorkflowDefinitions,
  appWorkflowIds,
  assistantWorkflowDefinitions,
  learningWorkflowDefinitions,
  shellWorkflowDefinitions,
} from "@/app/workflows";

const EXPECTED_WORKFLOW_IDS = [
  "startupWorkflow",
  "rootNavigationWorkflow",
  "menuWorkflow",
  "promptWorkflow",
  "continueWorkflow",
  "confirmWorkflow",
  "benchmarkChartWorkflow",
  "comparisonChartWorkflow",
  "benchmarkNextStepWorkflow",
  "readModeWorkflow",
  "runModeWorkflow",
  "traceModeWorkflow",
  "benchmarkModeWorkflow",
  "quizSessionWorkflow",
  "assessmentSessionWorkflow",
  "challengeSessionWorkflow",
  "examSessionWorkflow",
  "scoreboardSessionWorkflow",
  "benchmarkAssistantWorkflow",
  "runAssistantWorkflow",
  "scoreboardAssistantWorkflow",
];

test("workflow registry exposes every planned workflow exactly once", () => {
  assert.deepEqual(
    [...appWorkflowIds].sort(),
    [...EXPECTED_WORKFLOW_IDS].sort(),
  );
  assert.equal(new Set(appWorkflowIds).size, EXPECTED_WORKFLOW_IDS.length);
  assert.equal(shellWorkflowDefinitions.length, 9);
  assert.equal(learningWorkflowDefinitions.length, 9);
  assert.equal(assistantWorkflowDefinitions.length, 3);
});

test("every workflow machine has a readable initial snapshot", () => {
  for (const definition of appWorkflowDefinitions) {
    const snapshot = getInitialSnapshot(definition.machine);
    assert.notEqual(snapshot.value, undefined, definition.id);
  }
});
