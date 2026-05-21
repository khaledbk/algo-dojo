import assert from "node:assert/strict";
import test from "node:test";
import { buildAllTopics } from "@/app/catalog/topics";
import { ALGORITHM_TECHNIQUE, COMPLEXITY_ORDER } from "@/app/types/algorithms";
import { LEARNING_MODE } from "@/app/types/topic";
import {
  buildBenchmarkChartPreview,
  buildBenchmarkDemoDetails,
  buildComparisonChartPreview,
  buildComparisonDemoDetails,
} from "@/app/flows/algorithms/shared";

test("benchmark demo details surface description and complexity summary", () => {
  const details = buildBenchmarkDemoDetails({
    description:
      "Bubble sort compares neighboring values and swaps them until larger values drift right.",
    technique: ALGORITHM_TECHNIQUE.incremental,
    complexity: {
      bestCase: COMPLEXITY_ORDER.linear,
      averageCase: COMPLEXITY_ORDER.quadratic,
      worstCase: COMPLEXITY_ORDER.quadratic,
      auxiliarySpace: COMPLEXITY_ORDER.constant,
      graphOrder: COMPLEXITY_ORDER.quadratic,
    },
    learningNotes: ["Useful for learning swaps and loop invariants."],
  });

  assert.equal(
    details[0],
    "Bubble sort compares neighboring values and swaps them until larger values drift right.",
  );
  assert.equal(details[1], "Technique: Incremental · Expected growth: O(n²)");
  assert.ok(details.includes("Useful for learning swaps and loop invariants."));
});

test("comparison demo details explain shared-size benchmarking intent", () => {
  const details = buildComparisonDemoDetails({
    categoryLabel: "sort",
    algorithmCount: 6,
    defaultMaxLength: 250,
    extraNote:
      "All algorithms run against the same random input sizes so the chart emphasizes curve shape differences.",
  });

  assert.deepEqual(details, [
    "Benchmark 6 sort algorithms on the same input sizes.",
    "Default max size: 250 · Use compare mode to judge relative growth and latest timings.",
    "All algorithms run against the same random input sizes so the chart emphasizes curve shape differences.",
  ]);
});

test("benchmark chart preview exposes a single expected curve for the selected demo", () => {
  const preview = buildBenchmarkChartPreview({
    label: "Bubble sort",
    minInputSize: 8,
    defaultMaxInputSize: 120,
    maxInputSize: 200,
    complexity: {
      bestCase: COMPLEXITY_ORDER.linear,
      averageCase: COMPLEXITY_ORDER.quadratic,
      worstCase: COMPLEXITY_ORDER.quadratic,
      auxiliarySpace: COMPLEXITY_ORDER.constant,
      graphOrder: COMPLEXITY_ORDER.quadratic,
    },
  });

  assert.deepEqual(preview, {
    kind: "benchmark",
    title: "Bubble sort",
    minInputSize: 8,
    maxPreviewSize: 120,
    series: [
      {
        label: "Bubble sort",
        graphOrder: COMPLEXITY_ORDER.quadratic,
      },
    ],
  });
});

test("comparison chart preview uses the shared benchmark window across algorithms", () => {
  const preview = buildComparisonChartPreview({
    title: "Compare all sorts",
    defaultMaxLength: 250,
    algorithms: [
      {
        label: "Bubble sort",
        minInputSize: 8,
        maxInputSize: 250,
        complexity: {
          bestCase: COMPLEXITY_ORDER.linear,
          averageCase: COMPLEXITY_ORDER.quadratic,
          worstCase: COMPLEXITY_ORDER.quadratic,
          auxiliarySpace: COMPLEXITY_ORDER.constant,
          graphOrder: COMPLEXITY_ORDER.quadratic,
        },
      },
      {
        label: "Merge sort",
        minInputSize: 16,
        maxInputSize: 180,
        complexity: {
          bestCase: COMPLEXITY_ORDER.linearithmic,
          averageCase: COMPLEXITY_ORDER.linearithmic,
          worstCase: COMPLEXITY_ORDER.linearithmic,
          auxiliarySpace: COMPLEXITY_ORDER.linear,
          graphOrder: COMPLEXITY_ORDER.linearithmic,
        },
      },
    ],
  });

  assert.deepEqual(preview, {
    kind: "comparison",
    title: "Compare all sorts",
    minInputSize: 16,
    maxPreviewSize: 180,
    series: [
      {
        label: "Bubble sort",
        graphOrder: COMPLEXITY_ORDER.quadratic,
      },
      {
        label: "Merge sort",
        graphOrder: COMPLEXITY_ORDER.linearithmic,
      },
    ],
  });
});

test("source-backed algorithm topics auto-launch one combined benchmark mode", () => {
  const topics = buildAllTopics();

  const bubbleSort = topics.find((topic) => topic.key === "bubble-sort");
  const stackOperations = topics.find(
    (topic) => topic.key === "stack-operations",
  );

  assert.deepEqual(
    bubbleSort?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.benchmark],
  );
  assert.deepEqual(
    stackOperations?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.benchmark],
  );
});
