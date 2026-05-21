import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBenchmarkBarTitles,
  renderBenchmarkBarChartLabel,
  renderBenchmarkLineChartLabel,
  renderBenchmarkLineLegend,
} from "@/app/dashboard/shared/formatting";

test("benchmark chart title no longer includes the measured and expected legend", () => {
  const label = renderBenchmarkLineChartLabel(
    "Binary Search Tree Part I — O(n log n)",
  );

  assert.equal(label.includes("measured"), false);
  assert.equal(label.includes("expected"), false);
  assert.equal(label.includes("Binary Search Tree Part I"), true);
});

test("benchmark chart legend renders the measured and expected swatches separately", () => {
  const legend = renderBenchmarkLineLegend("O(n log n)");

  assert.equal(legend.includes("measured"), true);
  assert.equal(legend.includes("expected O(n log n)"), true);
});

test("benchmark bar chart uses compact sample indexes and label text", () => {
  assert.deepEqual(buildBenchmarkBarTitles(4), ["1", "2", "3", "4"]);
  assert.equal(
    renderBenchmarkBarChartLabel("Heap Sort — O(n log n)").includes("sample #"),
    true,
  );
});
