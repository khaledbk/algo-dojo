import assert from "node:assert/strict";
import test from "node:test";
import { getBenchmarkSamplePointLimit } from "@/app/constants/benchmarks";
import { buildSampleSizes } from "@/app/services/benchmarks/algorithmBenchmarks";

test("buildSampleSizes honors the requested total sample count including endpoints", () => {
  const sizes = buildSampleSizes(500, 10, 20);

  assert.equal(sizes.length, 20);
  assert.equal(sizes[0], 10);
  assert.equal(sizes[sizes.length - 1], 500);
});

test("benchmark sample limit scales with terminal width and clamps at the max", () => {
  assert.equal(getBenchmarkSamplePointLimit(80), 23);
  assert.equal(getBenchmarkSamplePointLimit(144), 36);
  assert.equal(getBenchmarkSamplePointLimit(186), 36);
  assert.equal(getBenchmarkSamplePointLimit(220), 36);
});
