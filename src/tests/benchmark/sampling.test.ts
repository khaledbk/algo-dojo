import assert from "node:assert/strict";
import test from "node:test";
import { getBenchmarkSamplePointLimit } from "@/app/constants/benchmarks";
import { benchmarkSort } from "@/app/services/benchmarks/algorithmBenchmarks";
import {
  ALGORITHM_TECHNIQUE,
  COMPLEXITY_ORDER,
  type SortAlgorithmDefinition,
} from "@/app/types/algorithms";

const sortDefinition: SortAlgorithmDefinition = {
  key: "sample-test-sort",
  label: "Sample Test Sort",
  description: "Test sort",
  learningNotes: [],
  technique: ALGORITHM_TECHNIQUE.incremental,
  complexity: {
    bestCase: COMPLEXITY_ORDER.linear,
    averageCase: COMPLEXITY_ORDER.linearithmic,
    worstCase: COMPLEXITY_ORDER.linearithmic,
    auxiliarySpace: COMPLEXITY_ORDER.constant,
    graphOrder: COMPLEXITY_ORDER.linearithmic,
  },
  minInputSize: 1,
  defaultMaxInputSize: 10,
  maxInputSize: 100,
  benchmarkRepetitions: () => 1,
  isStable: true,
  isInPlace: true,
  run: (values) => {
    return [...values].sort((left, right) => left - right);
  },
};

test("benchmarkSort uses the active sample-point limit for larger input sizes", () => {
  const points = benchmarkSort(sortDefinition, 100);
  const sampleLimit = getBenchmarkSamplePointLimit();

  assert.equal(points.length, Math.min(sampleLimit, 100));
  assert.equal(points[0]?.size, 1);
  assert.equal(points[points.length - 1]?.size, 100);
});

test("benchmarkSort samples each size up to 14", () => {
  const points = benchmarkSort(sortDefinition, 14);

  assert.equal(points.length, 14);
  assert.deepEqual(
    points.map((point) => point.size),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
});
