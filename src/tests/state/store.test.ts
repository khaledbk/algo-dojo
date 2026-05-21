import assert from "node:assert/strict";
import test from "node:test";
import { createDefaultSystemSnapshot } from "@/app/state/system/defaultSnapshot";
import {
  createAppStore,
  lessonActions,
  logActions,
  navigationActions,
  panelsActions,
  selectRenderedLessonLines,
  sessionActions,
  systemActions,
} from "@/app/state";

test("redux store composes dashboard state by domain", () => {
  const store = createAppStore();
  const snapshot = createDefaultSystemSnapshot();
  snapshot.updatedAt = 42;

  store.dispatch(
    navigationActions.setBreadcrumb(["Playground", "Algorithms", "Search"]),
  );
  store.dispatch(
    lessonActions.showLesson({
      title: "Read · Binary Search",
      lines: ["Binary search overview"],
      renderer: "code",
      mirrorConsoleToLesson: true,
    }),
  );
  store.dispatch(
    lessonActions.upsertLessonSection({
      id: "notes",
      lines: ["O(log n) comparisons in the balanced case."],
    }),
  );
  store.dispatch(
    panelsActions.setAuxiliaryPanel({
      title: " Run example ",
      lines: ["Waiting for input"],
      tone: "cyan",
    }),
  );
  store.dispatch(logActions.appendLogLines(["Indexed algorithms", "Ready"]));
  store.dispatch(sessionActions.beginSession({ title: "Binary Search" }));
  store.dispatch(
    sessionActions.setInteraction({
      kind: "prompt",
      requestId: "prompt-1",
      prompt: "Enter the search target",
      value: "12",
      submitted: false,
    }),
  );
  store.dispatch(sessionActions.appendPromptValue("3"));
  store.dispatch(systemActions.setSystemSnapshot(snapshot));

  const state = store.getState();

  assert.deepEqual(state.navigation.breadcrumb, [
    "Playground",
    "Algorithms",
    "Search",
  ]);
  assert.equal(state.lesson.title, "Read · Binary Search");
  assert.equal(state.lesson.renderer, "code");
  assert.equal(state.lesson.mirrorConsoleToLesson, true);
  assert.deepEqual(selectRenderedLessonLines(state), [
    "Binary search overview",
    "O(log n) comparisons in the balanced case.",
  ]);
  assert.deepEqual(state.log.lines, ["Indexed algorithms", "Ready"]);
  assert.equal(state.session.active, true);
  assert.equal(state.session.title, "Binary Search");
  assert.equal(state.session.interaction?.kind, "prompt");
  assert.equal(
    state.session.interaction?.kind === "prompt"
      ? state.session.interaction.value
      : "",
    "123",
  );
  assert.equal(state.panels.auxiliaryPanel?.title, " Run example ");
  assert.equal(state.system.snapshot.updatedAt, 42);
  assert.equal(state.workflows.startup.state, "booting");
  assert.equal(state.workflows.rootNavigation.state, "booting");
  assert.deepEqual(state.workflows.activeLearning, []);
  assert.equal(state.workflows.activeAssistant, null);
});
