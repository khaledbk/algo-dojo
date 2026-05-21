import assert from "node:assert/strict";
import test from "node:test";
import { AppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { getAppStore, resetAppStore } from "@/app/state";

test("workflow coordinator restores the outer learning workflow after nested runs", async () => {
  resetAppStore();
  const coordinator = new AppWorkflowCoordinator();
  const store = getAppStore();

  assert.equal(store?.getState().workflows.startup.state, "booting");
  assert.equal(store?.getState().workflows.rootNavigation.state, "booting");
  coordinator.sendStartup({ type: "CATALOG_INDEXED" });
  coordinator.sendRootNavigation({ type: "BOOTSTRAP_COMPLETE" });
  assert.equal(store?.getState().workflows.startup.state, "catalogIndexed");
  assert.equal(store?.getState().workflows.rootNavigation.state, "groupPicker");

  await coordinator.runLearningWorkflow(
    "benchmark",
    "Benchmark · Heap Sort",
    async (outer) => {
      assert.equal(
        store?.getState().workflows.activeLearning[0]?.kind,
        "benchmark",
      );
      assert.equal(
        store?.getState().workflows.activeLearning[0]?.state,
        "selectingScenario",
      );

      outer.send({ type: "SCENARIO_SELECTED" });
      outer.send({ type: "INPUT_CONFIRMED" });
      outer.send({ type: "BENCHMARK_COMPLETED" });
      assert.equal(
        store?.getState().workflows.activeLearning[0]?.state,
        "presentingResults",
      );

      await coordinator.runLearningWorkflow(
        "quiz",
        "Quiz · Arrays",
        async (inner) => {
          assert.equal(store?.getState().workflows.activeLearning.length, 2);
          assert.equal(
            store?.getState().workflows.activeLearning[1]?.kind,
            "quiz",
          );
          inner.send({ type: "QUESTIONS_READY" });
          inner.send({ type: "BACK" });
        },
      );

      coordinator.sendActiveLearningEvent({ type: "CONTINUE" });
      assert.equal(outer.snapshot().value, "completed");
      assert.equal(
        store?.getState().workflows.activeLearning[0]?.state,
        "completed",
      );
    },
  );

  assert.deepEqual(store?.getState().workflows.activeLearning, []);

  await coordinator.runAssistantWorkflow("run", async (assistant) => {
    assistant.send({
      type: "QUESTION_RECEIVED",
      question: "Explain this output",
    });
    assert.equal(store?.getState().workflows.activeAssistant?.kind, "run");
    assert.equal(
      store?.getState().workflows.activeAssistant?.state,
      "validatingQuestion",
    );
    assistant.send({ type: "QUESTION_ACCEPTED" });
    assistant.send({ type: "PREFLIGHT_READY" });
    assistant.send({ type: "ANSWER_COMPLETED" });
    assistant.send({ type: "EXIT" });
  });

  assert.equal(store?.getState().workflows.activeAssistant, null);

  coordinator.dispose();
});
