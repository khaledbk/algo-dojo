import assert from "node:assert/strict";
import test from "node:test";
import { createActor } from "xstate";
import {
  benchmarkAssistantWorkflowMachine,
  runAssistantWorkflowMachine,
  scoreboardAssistantWorkflowMachine,
} from "@/app/workflows";

test("benchmark assistant workflow loops through a successful answer", () => {
  const actor = createActor(benchmarkAssistantWorkflowMachine);
  actor.start();

  actor.send({ type: "START" });
  actor.send({
    type: "QUESTION_RECEIVED",
    question: "Why does quick sort flatten here?",
  });
  actor.send({ type: "QUESTION_ACCEPTED" });
  actor.send({ type: "PREFLIGHT_READY" });
  actor.send({ type: "ANSWER_COMPLETED" });
  actor.send({ type: "EXIT" });

  assert.equal(actor.getSnapshot().value, "finished");
  assert.equal(actor.getSnapshot().context.turnCount, 1);
  assert.equal(
    actor.getSnapshot().context.lastQuestion,
    "Why does quick sort flatten here?",
  );

  actor.stop();
});

test("run assistant workflow records blocked preflight state", () => {
  const actor = createActor(runAssistantWorkflowMachine);
  actor.start();

  actor.send({ type: "START" });
  actor.send({
    type: "QUESTION_RECEIVED",
    question: "Explain this observer output",
  });
  actor.send({ type: "QUESTION_ACCEPTED" });
  actor.send({
    type: "PREFLIGHT_BLOCKED",
    reason: "AI gateway unavailable",
  });

  assert.equal(actor.getSnapshot().value, "unavailable");
  assert.equal(
    actor.getSnapshot().context.blockedReason,
    "AI gateway unavailable",
  );

  actor.stop();
});

test("scoreboard assistant workflow resets after a validation failure", () => {
  const actor = createActor(scoreboardAssistantWorkflowMachine);
  actor.start();

  actor.send({ type: "START" });
  actor.send({
    type: "QUESTION_RECEIVED",
    question: "   ",
  });
  actor.send({
    type: "QUESTION_REJECTED",
    reason: "Invalid question.",
  });

  assert.equal(actor.getSnapshot().value, "awaitingQuestion");
  assert.equal(actor.getSnapshot().context.error, "Invalid question.");

  actor.send({ type: "RESET" });
  assert.equal(actor.getSnapshot().value, "idle");
  assert.equal(actor.getSnapshot().context.turnCount, 0);

  actor.stop();
});
