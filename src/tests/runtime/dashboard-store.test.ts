import assert from "node:assert/strict";
import test from "node:test";
import { DashboardStore } from "@/app/dashboard/ink/store";

test("dashboard store resolves menu, prompt, and confirm interactions", async () => {
  const store = new DashboardStore();
  const token = store.createWorkflowToken();
  const menuPromise = store.showMenu("Pick a mode", [
    { key: "read", label: "Read" },
    { key: "run", label: "Run" },
  ]);

  assert.equal(store.getState().baseMode, "menu");
  assert.equal(token.isActive(), false);

  store.moveMenuSelection(1);
  store.resolveSelectedMenuItem();
  const menuChoice = await menuPromise;
  assert.equal(typeof menuChoice, "object");
  if (typeof menuChoice === "string") {
    throw new Error("Expected a resolved menu item.");
  }
  assert.equal(menuChoice.key, "run");

  const promptPromise = store.promptText("Enter size", {
    clearOnSubmit: true,
  });
  store.appendPromptValue("6");
  store.appendPromptValue("4");
  store.submitPromptValue();
  assert.equal(await promptPromise, "64");
  assert.equal(store.getState().interaction?.kind, "prompt");

  const confirmPromise = store.requestConfirm("Leave the playground?", {
    confirmLabel: "Leave",
    cancelLabel: "Stay",
  });
  store.moveConfirmSelection("next");
  store.handleConfirmResult(true);
  assert.equal(await confirmPromise, true);
  assert.equal(store.getState().confirm, null);

  store.destroy();
});

test("dashboard store settles pending interactions when destroyed", async () => {
  const store = new DashboardStore();
  const menuPromise = store.showMenu("Pick a topic", [
    { key: "binary-search", label: "Binary Search" },
  ]);
  const promptPromise = store.promptText("Enter target");
  const continuePromise = store.waitForContinue();
  const nextStepPromise = store.waitForBenchmarkNextStep();
  const confirmPromise = store.requestConfirm("Leave now?");

  store.destroy();

  assert.equal(await menuPromise, "exit");
  await assert.rejects(promptPromise, /Dashboard destroyed/);
  await assert.rejects(continuePromise, /Dashboard destroyed/);
  assert.equal(await nextStepPromise, "exit");
  assert.equal(await confirmPromise, false);
});

test("dashboard store returns a stable snapshot between mutations", () => {
  const store = new DashboardStore();

  const firstSnapshot = store.getState();
  const secondSnapshot = store.getState();

  assert.equal(firstSnapshot, secondSnapshot);

  store.setBreadcrumb(["Playground", "Algorithms"]);

  const thirdSnapshot = store.getState();

  assert.notEqual(thirdSnapshot, secondSnapshot);
  assert.deepEqual(thirdSnapshot.breadcrumb, ["Playground", "Algorithms"]);

  store.destroy();
});
