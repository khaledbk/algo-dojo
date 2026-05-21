import assert from "node:assert/strict";
import test from "node:test";
import { createActor } from "xstate";
import { rootNavigationWorkflowMachine } from "@/app/workflows";

const advanceToLaunchingMode = (autoLaunchMode = "run") => {
  const actor = createActor(rootNavigationWorkflowMachine);
  actor.start();
  actor.send({ type: "BOOTSTRAP_COMPLETE" });
  actor.send({ type: "SELECT_GROUP", group: "patterns" });
  actor.send({ type: "SKIP_CATEGORY" });
  actor.send({
    type: "SELECT_TOPIC",
    topic: "factory",
    autoLaunchMode,
  });
  return actor;
};

test("root navigation contract ignores invalid events for the current state", () => {
  const cases = [
    {
      name: "booting ignores topic selection before bootstrap",
      setup: () => {
        const actor = createActor(rootNavigationWorkflowMachine);
        actor.start();
        return actor;
      },
      event: { type: "SELECT_TOPIC", topic: "binary-search" } as const,
    },
    {
      name: "group picker ignores back without a prior picker",
      setup: () => {
        const actor = createActor(rootNavigationWorkflowMachine);
        actor.start();
        actor.send({ type: "BOOTSTRAP_COMPLETE" });
        return actor;
      },
      event: { type: "BACK" } as const,
    },
    {
      name: "launching mode ignores later mode selection",
      setup: () => advanceToLaunchingMode(),
      event: { type: "SELECT_MODE", mode: "benchmark" } as const,
    },
  ];

  for (const contractCase of cases) {
    const actor = contractCase.setup();
    const before = actor.getSnapshot();

    actor.send(contractCase.event);

    assert.equal(actor.getSnapshot().value, before.value, contractCase.name);
    assert.deepEqual(
      actor.getSnapshot().context,
      before.context,
      contractCase.name,
    );
    actor.stop();
  }
});

test("root navigation contract sends auto-launched back navigation to topic picker and clears launch context", () => {
  const actor = advanceToLaunchingMode();

  actor.send({ type: "BACK" });

  assert.equal(actor.getSnapshot().value, "topicPicker");
  assert.equal(actor.getSnapshot().context.group, "patterns");
  assert.equal(actor.getSnapshot().context.categorySkipped, true);
  assert.equal(actor.getSnapshot().context.topic, undefined);
  assert.equal(actor.getSnapshot().context.mode, undefined);
  assert.equal(actor.getSnapshot().context.autoLaunchMode, undefined);
  actor.stop();
});

test("root navigation contract requires reset after failure", () => {
  const actor = createActor(rootNavigationWorkflowMachine);
  actor.start();

  actor.send({ type: "FAIL", reason: "bootstrap failed" });
  assert.equal(actor.getSnapshot().value, "failed");

  actor.send({ type: "BOOTSTRAP_COMPLETE" });
  assert.equal(actor.getSnapshot().value, "failed");

  actor.send({ type: "RESET" });
  assert.equal(actor.getSnapshot().value, "booting");
  assert.deepEqual(actor.getSnapshot().context, {
    group: undefined,
    algorithmCategory: undefined,
    category: undefined,
    categorySkipped: false,
    topic: undefined,
    mode: undefined,
    autoLaunchMode: undefined,
    error: undefined,
  });

  actor.stop();
});
