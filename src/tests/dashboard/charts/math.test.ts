import assert from "node:assert/strict";
import test from "node:test";
import {
  buildExpectedSeries,
  buildSharedAxisExpectedSeriesCollection,
  evaluateComplexity,
  normalizeSeries,
  normalizeSeriesCollection,
  separateBenchmarkSeriesForDisplay,
} from "@/app/services/dashboard/chartMath";
import { COMPLEXITY_ORDER } from "@/app/types/algorithms";

test("evaluateComplexity uses runtime complexity constants", () => {
  assert.equal(evaluateComplexity(16, COMPLEXITY_ORDER.constant), 1);
  assert.equal(evaluateComplexity(16, COMPLEXITY_ORDER.logarithmic), 4);
  assert.equal(evaluateComplexity(16, COMPLEXITY_ORDER.fractionalPower), 4);
  assert.equal(evaluateComplexity(16, COMPLEXITY_ORDER.linearithmic), 64);
});

test("buildExpectedSeries still normalizes a single category to its own range", () => {
  assert.deepEqual(
    buildExpectedSeries([2, 4, 8], COMPLEXITY_ORDER.linear),
    [25, 50, 100],
  );
});

test("buildExpectedSeries supports quadratic and exponential benchmark orders", () => {
  assert.deepEqual(
    buildExpectedSeries([2, 4, 8], COMPLEXITY_ORDER.quadratic),
    [6.25, 25, 100],
  );
  assert.deepEqual(
    buildExpectedSeries([2, 4, 8], COMPLEXITY_ORDER.exponential),
    [1.563, 6.25, 100],
  );
});

test("normalizeSeries scales sub-millisecond timings against the real max", () => {
  assert.deepEqual(normalizeSeries([0.0004, 0.0012]), [33.333, 100]);
});

test("normalizeSeriesCollection keeps compare-all measurements on one shared scale", () => {
  const [bubble, quick] = normalizeSeriesCollection([
    [0.0005, 0.0048],
    [0.0004, 0.0012],
  ]);

  assert.deepEqual(bubble, [10.417, 100]);
  assert.deepEqual(quick, [8.333, 25]);
  assert.ok(bubble[bubble.length - 1] > quick[quick.length - 1]);
});

test("shared-axis expected previews preserve relative separation between categories", () => {
  const [linear, quadratic] = buildSharedAxisExpectedSeriesCollection(
    [2, 4, 8],
    [COMPLEXITY_ORDER.linear, COMPLEXITY_ORDER.quadratic],
  );

  assert.deepEqual(linear, [3.125, 6.25, 12.5]);
  assert.deepEqual(quadratic, [6.25, 25, 100]);
  assert.ok(quadratic[quadratic.length - 1] > linear[linear.length - 1]);
});

test("benchmark display separation nudges overlapping expected points", () => {
  const separated = separateBenchmarkSeriesForDisplay({
    measured: [0, 24, 48, 100],
    expected: [0, 24, 48, 100],
    chartHeightRows: 21,
  });

  assert.deepEqual(separated.measured, [0, 24, 48, 100]);
  assert.deepEqual(separated.expected, [7.635, 31.635, 55.635, 92.365]);
});

test("benchmark display separation leaves already distinct points untouched", () => {
  const separated = separateBenchmarkSeriesForDisplay({
    measured: [15, 18, 37, 91],
    expected: [0, 24, 48, 100],
    chartHeightRows: 21,
  });

  assert.deepEqual(separated.expected, [0, 24, 48, 100]);
});
