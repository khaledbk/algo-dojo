import assert from "node:assert/strict";
import test from "node:test";
import { createActor } from "xstate";
import {
  benchmarkChartWorkflowMachine,
  benchmarkNextStepWorkflowMachine,
  comparisonChartWorkflowMachine,
  confirmWorkflowMachine,
  continueWorkflowMachine,
  menuWorkflowMachine,
  promptWorkflowMachine,
  rootNavigationWorkflowMachine,
  startupWorkflowMachine,
} from "@/app/workflows";

test("startup workflow models the shell boot sequence and retry path", () => {
  const actor = createActor(startupWorkflowMachine);
  actor.start();

  assert.equal(actor.getSnapshot().value, "booting");
  actor.send({ type: "CATALOG_INDEXED" });
  actor.send({ type: "CONTENT_LOADED" });
  actor.send({ type: "CHALLENGES_LOADED" });
  actor.send({ type: "SCOREBOARD_READY" });
  actor.send({ type: "AI_PREFLIGHT_READY" });
  actor.send({ type: "STARTUP_COMPLETE" });

  assert.equal(actor.getSnapshot().value, "ready");

  actor.send({ type: "FAIL", reason: "network timeout" });
  assert.equal(actor.getSnapshot().value, "ready");

  actor.stop();
});

test("root navigation workflow covers group, topic, and mode selection", () => {
  const actor = createActor(rootNavigationWorkflowMachine);
  actor.start();

  actor.send({ type: "BOOTSTRAP_COMPLETE" });
  actor.send({ type: "SELECT_GROUP", group: "algorithms" });
  assert.equal(actor.getSnapshot().value, "algorithmCategoryPicker");
  actor.send({
    type: "SELECT_ALGORITHM_CATEGORY",
    category: "practice",
  });
  assert.equal(actor.getSnapshot().value, "categoryPicker");
  actor.send({
    type: "SELECT_CONTENT_CATEGORY",
    category: "Search",
  });
  actor.send({ type: "SELECT_TOPIC", topic: "binary-search" });
  actor.send({ type: "SELECT_MODE", mode: "run" });

  assert.equal(actor.getSnapshot().value, "launchingMode");
  actor.send({ type: "MODE_LAUNCHED" });
  assert.equal(actor.getSnapshot().value, "runningMode");
  assert.equal(actor.getSnapshot().context.group, "algorithms");
  assert.equal(actor.getSnapshot().context.algorithmCategory, "practice");
  assert.equal(actor.getSnapshot().context.category, "Search");
  assert.equal(actor.getSnapshot().context.topic, "binary-search");
  assert.equal(actor.getSnapshot().context.mode, "run");

  actor.send({ type: "MODE_FINISHED" });
  assert.equal(actor.getSnapshot().value, "modePicker");

  actor.stop();
});

test("root navigation workflow returns to the right picker for skipped categories and auto-launch topics", () => {
  const actor = createActor(rootNavigationWorkflowMachine);
  actor.start();

  actor.send({ type: "BOOTSTRAP_COMPLETE" });
  actor.send({ type: "SELECT_GROUP", group: "patterns" });
  assert.equal(actor.getSnapshot().value, "categoryPicker");

  actor.send({ type: "SKIP_CATEGORY" });
  assert.equal(actor.getSnapshot().value, "topicPicker");
  assert.equal(actor.getSnapshot().context.categorySkipped, true);

  actor.send({
    type: "SELECT_TOPIC",
    topic: "factory",
    autoLaunchMode: "run",
  });
  assert.equal(actor.getSnapshot().value, "launchingMode");
  assert.equal(actor.getSnapshot().context.autoLaunchMode, "run");

  actor.send({ type: "MODE_LAUNCHED" });
  actor.send({ type: "MODE_FINISHED" });
  assert.equal(actor.getSnapshot().value, "topicPicker");
  assert.equal(actor.getSnapshot().context.topic, undefined);

  actor.send({ type: "BACK" });
  assert.equal(actor.getSnapshot().value, "groupPicker");

  actor.stop();
});

test("menu and prompt workflows track user-facing input state", () => {
  const menuActor = createActor(menuWorkflowMachine);
  menuActor.start();
  menuActor.send({
    type: "OPEN",
    title: "Pick a topic",
    itemCount: 3,
    selectedIndex: 0,
  });
  menuActor.send({ type: "MOVE", delta: 1 });
  menuActor.send({ type: "MOVE", delta: 1 });
  menuActor.send({ type: "SUBMIT" });
  menuActor.send({ type: "RESOLVE" });

  assert.equal(menuActor.getSnapshot().value, "completed");
  assert.equal(menuActor.getSnapshot().context.selectedIndex, 2);

  const promptActor = createActor(promptWorkflowMachine);
  promptActor.start();
  promptActor.send({ type: "OPEN", prompt: "Enter max size", value: "12" });
  promptActor.send({ type: "TYPE", text: "8" });
  promptActor.send({ type: "TRIM" });
  promptActor.send({ type: "SUBMIT" });
  promptActor.send({ type: "COMPLETE" });

  assert.equal(promptActor.getSnapshot().value, "completed");
  assert.equal(promptActor.getSnapshot().context.submittedValue, "12");

  menuActor.stop();
  promptActor.stop();
});

test("confirm, continue, and next-step workflows model terminal choices", () => {
  const confirmActor = createActor(confirmWorkflowMachine);
  confirmActor.start();
  confirmActor.send({
    type: "OPEN",
    message: "Leave this benchmark session?",
    confirmLabel: "Leave",
    cancelLabel: "Stay",
  });
  confirmActor.send({ type: "SELECT_NEXT" });
  confirmActor.send({ type: "SUBMIT" });

  assert.equal(confirmActor.getSnapshot().value, "confirmed");

  const continueActor = createActor(continueWorkflowMachine);
  continueActor.start();
  continueActor.send({ type: "ARM", readyAt: 10 });
  continueActor.send({ type: "CONTINUE" });

  assert.equal(continueActor.getSnapshot().value, "completed");
  assert.equal(continueActor.getSnapshot().context.readyAt, 10);

  const nextStepActor = createActor(benchmarkNextStepWorkflowMachine);
  nextStepActor.start();
  nextStepActor.send({ type: "OPEN" });
  nextStepActor.send({ type: "CHOOSE_RERUN" });

  assert.equal(nextStepActor.getSnapshot().value, "rerun");

  confirmActor.stop();
  continueActor.stop();
  nextStepActor.stop();
});

test("chart workflows clamp table scrolling and close cleanly", () => {
  const benchmarkActor = createActor(benchmarkChartWorkflowMachine);
  benchmarkActor.start();
  benchmarkActor.send({ type: "SHOW", title: "Quick Sort" });
  benchmarkActor.send({ type: "SCROLL_TABLE", delta: 4, maxOffset: 3 });
  benchmarkActor.send({ type: "SCROLL_TABLE", delta: -10, maxOffset: 3 });

  assert.equal(benchmarkActor.getSnapshot().value, "visible");
  assert.equal(benchmarkActor.getSnapshot().context.tableOffset, 0);

  benchmarkActor.send({ type: "CLOSE" });
  assert.equal(benchmarkActor.getSnapshot().value, "dismissed");

  const comparisonActor = createActor(comparisonChartWorkflowMachine);
  comparisonActor.start();
  comparisonActor.send({ type: "SHOW", title: "Sort Comparison" });
  comparisonActor.send({ type: "SCROLL_TABLE", delta: 2, maxOffset: 5 });

  assert.equal(comparisonActor.getSnapshot().context.tableOffset, 2);

  comparisonActor.stop();
  benchmarkActor.stop();
});
