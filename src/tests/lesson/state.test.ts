import assert from "node:assert/strict";
import test from "node:test";
import { createDashboardLessonState } from "@/app/dashboard/shared/lessonState";

test("lesson state appends dynamic sections after base transcript lines", () => {
  const lessonState = createDashboardLessonState();

  lessonState.setBaseLines(["line 1", "line 2"]);
  lessonState.upsertSection({
    id: "assistant",
    lines: ["", "── Ai Assistant ──", "[candidate]: explain this"],
  });

  assert.deepEqual(lessonState.getRenderedLines(), [
    "line 1",
    "line 2",
    "",
    "── Ai Assistant ──",
    "[candidate]: explain this",
  ]);
});

test("lesson state updates a section in place without duplicating it", () => {
  const lessonState = createDashboardLessonState();

  lessonState.setBaseLines(["root"]);
  lessonState.upsertSection({
    id: "assistant",
    lines: ["[ai-assistant]: Thinking..."],
  });
  lessonState.upsertSection({
    id: "assistant",
    lines: ["[ai-assistant]: final answer"],
  });

  assert.deepEqual(lessonState.getRenderedLines(), [
    "root",
    "[ai-assistant]: final answer",
  ]);
});

test("lesson state removes sections without touching the base transcript", () => {
  const lessonState = createDashboardLessonState();

  lessonState.setBaseLines(["root"]);
  lessonState.upsertSection({
    id: "assistant",
    lines: ["[candidate]: hi"],
  });
  lessonState.removeSection("assistant");

  assert.deepEqual(lessonState.getRenderedLines(), ["root"]);
});
