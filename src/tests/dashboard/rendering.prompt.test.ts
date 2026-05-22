import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import { renderDashboard } from "@/app/dashboard/ink/app";
import {
  buildBaseState,
  buildConfirm,
  buildPrompt,
} from "@/tests/dashboard/rendering.fixtures";

test("prompt rendering shows the typed value inside the input frame", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      interaction: buildPrompt(),
    },
    120,
    36,
  );

  assert.match(output, /racecar/);
});

test("assistant prompt clears immediately after submit when configured", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      interaction: buildPrompt({
        submitted: true,
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          clearOnSubmit: true,
          placeholder: "Ask about this benchmark",
        },
      }),
    },
    120,
    24,
  );

  assert.doesNotMatch(output, /racecar/);
  assert.match(output, /Ask about this benchmark/);
});

test("confirm rendering keeps both actions on one centered row", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      confirm: buildConfirm({
        confirmLabel: "Yes, leave this exam",
        cancelLabel: "No, continue this exam",
      }),
    },
    120,
    36,
  );

  const combinedChoiceLine = output
    .split("\n")
    .map((line) => stripAnsi(line))
    .find((line) => {
      return (
        line.includes("No, continue this exam") &&
        line.includes("Yes, leave this exam")
      );
    });

  assert.ok(combinedChoiceLine);
});

test("prompt screens keep the preserved read pane scrollable", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonScroll: 8,
      lessonLines: Array.from(
        { length: 24 },
        (_, index) => `Practice read line ${index + 1}`,
      ),
      interaction: buildPrompt({
        options: {
          inputLabel: "Your answer",
          multiline: true,
          preserveMainText: true,
          scrollMainTextWithArrows: true,
        },
      }),
    },
    120,
    24,
  );

  assert.match(output, /Practice read line 8|Practice read line 9/);
  assert.doesNotMatch(output, /Practice read line 1(?!\d)/);
});
