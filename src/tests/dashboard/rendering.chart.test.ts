import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import { buildReadBody } from "@/app/flows/modes/read";
import { renderDashboard } from "@/app/dashboard/ink/app";
import {
  ANSI_TRUECOLOR_BACKGROUND_PATTERN,
  ANSI_TRUECOLOR_FOREGROUND_PATTERN,
  buildBaseState,
  buildBenchmarkState,
  buildPrompt,
} from "@/tests/dashboard/rendering.fixtures";

test("chart rendering places the assistant prompt above the bars", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      interaction: buildPrompt({
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          preserveMainText: true,
          minRows: 2,
        },
      }),
    },
    120,
    36,
  );

  const lines = output.split("\n").map((line) => stripAnsi(line));
  const assistantLineIndex = lines.findIndex((line) =>
    line.includes("Ai Assistant"),
  );
  const sampleTimingsLineIndex = lines.findIndex((line) =>
    line.includes(" Sample timings "),
  );

  assert.notEqual(assistantLineIndex, -1);
  assert.notEqual(sampleTimingsLineIndex, -1);
  assert.ok(assistantLineIndex < sampleTimingsLineIndex);
});

test("chart rendering keeps the graph legend visible inside the dashboard frame", () => {
  const output = renderDashboard(buildBenchmarkState(), 160, 40);

  assert.match(output, /Legend:/);
  assert.match(output, /expected O\(n²\)/);
});

test("benchmark read pane honors lessonScroll", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      lessonScroll: 10,
      lessonLines: Array.from(
        { length: 24 },
        (_, index) => `Benchmark read line ${index + 1}`,
      ),
    },
    120,
    24,
  );

  assert.match(output, /Benchmark read line 10|Benchmark read line 11/);
  assert.doesNotMatch(output, /Benchmark read line 1(?!\d)/);
});

test("source-backed benchmark screen keeps full binary search source readable", async () => {
  const readBody = await buildReadBody(
    {
      title: "Read · Binary Search",
      sourcePaths: ["src/algorithms/search/binary.ts"],
    },
    { includeContinueHint: false },
  );
  const output = renderDashboard(
    {
      ...buildBaseState(),
      breadcrumb: [
        "Playground",
        "Algorithms",
        "Measure",
        "Search",
        "Binary Search",
        "Benchmark",
      ],
      lessonTitle: "Read · Binary Search",
      lessonRenderer: "code",
      lessonLines: [
        ...readBody,
        "",
        "── Benchmark ──",
        "Benchmark input is below. Use Up/Down to scroll this section while typing.",
        "Press Enter to submit the current value. Ctrl-B goes back. Esc quits.",
      ],
      sideMetrics: {
        title: "Benchmark · Binary Search",
        stageLabel:
          "Binary search repeatedly cuts a sorted array in half to find the target range quickly.",
        rows: [
          ["Technique", "Divide and Conquer"],
          ["Expected growth", "O(log n)"],
          ["Note 3", "It only works correctly on sorted input."],
        ],
      },
    },
    160,
    28,
  );
  const plain = stripAnsi(output);

  assert.match(
    plain,
    /export const binarySearch = \(values: number\[], target: number\): number => \{/,
  );
  assert.match(
    plain,
    /const middleIndex = Math\.floor\(\(leftIndex \+ rightIndex\) \/ 2\);/,
  );
  assert.match(plain, /const middleValue = values\[middleIndex\];/);
  assert.doesNotMatch(output, ANSI_TRUECOLOR_FOREGROUND_PATTERN);
  assert.doesNotMatch(output, ANSI_TRUECOLOR_BACKGROUND_PATTERN);
});
