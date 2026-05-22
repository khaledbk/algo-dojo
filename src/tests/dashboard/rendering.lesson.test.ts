import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import { renderDashboard } from "@/app/dashboard/ink/app";
import { theme } from "@/utils/terminalTheme";
import {
  buildBaseState,
  buildBenchmarkState,
  buildPrompt,
} from "@/tests/dashboard/rendering.fixtures";

test("code-mode lesson wraps long assistant transcript lines instead of clipping them", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      lessonRenderer: "code",
      lessonLines: [
        "Read header",
        "",
        "── Ai Assistant ──",
        "",
        "[candidate]: explain bubble sort",
        "[ai-assistant]: The time complexity of bubble sort is O(n^2) for average and worst cases, and O(n) for the best case when the array is already sorted. The auxiliary space complexity stays O(1) because it sorts in place.\n\nThe technique is described as incremental, which means the algorithm expands a sorted prefix one swap at a time until each pass pushes the next largest value into position.",
      ],
    },
    120,
    36,
  );

  assert.doesNotMatch(output, /\.\.\.|…/);
  assert.match(output, /The auxiliary space complexity stays O\(1\)/);
  assert.match(output, /The technique is described as incremental/);
});

test("code-mode lesson wraps long worked-example lines instead of clipping them", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonRenderer: "code",
      lessonLines: [
        'Worked example: {"items":[{"weight":1,"value":1},{"weight":3,"value":4},{"weight":4,"value":5},{"weight":5,"value":7}],"capacity":7}',
      ],
    },
    120,
    24,
  );

  assert.doesNotMatch(output, /\.\.\.|…/);
  assert.match(output, /capacity":7/);
});

test("lesson rendering keeps transcript on the left and input in the side pane", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonRenderer: "code",
      lessonTitle: "Scoreboard · AI Foundations",
      lessonLines: [
        "Score snapshot stays in the left pane.",
        "Use arrow keys to keep reading the scoreboard history.",
        "",
        "── Ai Assistant ──",
        "[candidate]: explain the missed question",
        "[ai-assistant]: The score transcript stays scrollable on the left, and the answer wraps instead of clipping when the message becomes much longer than the available row width in the scoreboard lesson pane.",
      ],
      sideMetrics: {
        title: "Scoreboard · AI Foundations",
        stageLabel: "Quiz · AI",
        progressPercent: 100,
        primaryMetricLabel: "Score",
        primaryMetricPercent: 94,
        rows: [
          ["Topic", "AI"],
          ["Runs", "3 total · 2 done"],
        ],
        detailLines: [
          `${theme.success("Q1:")} ${theme.value("What does encapsulation protect in object-oriented design?")}`,
          "",
          `${theme.error("Q2:")} ${theme.value("Which statement about inheritance is incorrect for this quiz review?")}`,
          "",
          `${theme.success("Q3:")} ${theme.value("Why can polymorphism reduce conditional branching in client code?")}`,
        ],
      },
      interaction: buildPrompt({
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          promptPane: "side",
          placeholder: "Ask about this scoreboard",
          preserveMainText: true,
          scrollMainTextWithArrows: true,
          minRows: 3,
        },
      }),
    },
    120,
    28,
  );

  const plain = stripAnsi(output);
  const progressLine = plain
    .split("\n")
    .find((line) => line.includes("Progress:"));
  const scoreLine = plain.split("\n").find((line) => line.includes("Score:"));

  assert.match(plain, /Scoreboard · AI Foundations/);
  assert.match(plain, /explain the missed question/);
  assert.match(plain, /the answer wraps instead of clipping/);
  assert.match(plain, /Q1: What does encapsulation protect/);
  assert.match(plain, /racecar/);
  assert.ok(progressLine !== undefined);
  assert.ok(scoreLine !== undefined);
  assert.equal(progressLine?.indexOf("█"), scoreLine?.indexOf("█"));
  assert.doesNotMatch(plain, /\.\.\.|…/);
  assert.equal((plain.match(/Ai Assistant/g) ?? []).length, 2);
  assert.match(plain, /←\/→ details/);
});

test("details pane scrolls long question lists without clipping labels or text", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      sidePaneScroll: 10,
      lessonTitle: "Scoreboard · Scroll check",
      sideMetrics: {
        title: "Scoreboard · Scroll check",
        stageLabel: "Assessment · OOP",
        progressPercent: 88,
        primaryMetricLabel: "Score",
        primaryMetricPercent: 72,
        rows: [["Topic", "OOP"]],
        detailLines: Array.from({ length: 18 }, (_, index) => {
          const marker =
            index % 2 === 0
              ? theme.success(`Q${index + 1}:`)
              : theme.error(`Q${index + 1}:`);

          return `${marker} ${theme.value(`This is the full text for question ${index + 1} in the scrollable details pane.`)}`;
        }),
      },
    },
    120,
    20,
  );

  const plain = stripAnsi(output);

  assert.doesNotMatch(plain, /Q1: This is the full text for question 1/);
  assert.match(plain, /Q3: This is the full text for question 3/);
  assert.match(plain, /Q6: This is the full text for question 6/);
  assert.doesNotMatch(plain, /\.\.\.|…/);
  assert.match(plain, /←\/→ details/);
});
