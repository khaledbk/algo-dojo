import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import {
  renderBarChart,
  renderBenchmarkLineChart,
  renderComparisonLineChart,
  renderTable,
} from "@/app/dashboard/ink/charts";

test("renderTable fits within width without clipped overflow markers", () => {
  const lines = renderTable({
    headers: ["#", "size", "avg ms", "order"],
    rows: [
      ["1", "10", "0.000142", "O(n)"],
      ["2", "37", "0.000130", "O(n)"],
      ["3", "63", "0.000184", "O(n)"],
    ],
    width: 44,
    height: 8,
  }).map((line) => stripAnsi(line));

  assert.ok(lines.every((line) => line.length <= 44));
  assert.ok(lines.every((line) => !line.includes("…")));
});

test("renderBenchmarkLineChart draws connected plotted output", () => {
  const lines = renderBenchmarkLineChart({
    chart: {
      title: "Stack Push and Pop — O(n)",
      notes: [],
      measured: { x: ["10", "37", "63", "90"], y: [5, 25, 50, 100] },
      expected: {
        label: "O(n)",
        x: ["10", "37", "63", "90"],
        y: [0, 20, 55, 95],
      },
      table: { headers: ["#"], rows: [["1"]] },
      bars: { titles: ["1"], data: [1] },
    },
    width: 48,
    height: 14,
  }).map((line) => stripAnsi(line));

  const plottedCharacters = lines.join("").replace(/[ 0-9│└─]/g, "");
  assert.ok(plottedCharacters.length > 10);
});

test("renderBenchmarkLineChart appends a colored measured and expected legend", () => {
  const lines = renderBenchmarkLineChart({
    chart: {
      title: "Stack Push and Pop — O(n)",
      notes: [],
      measured: { x: ["10", "37", "63", "90"], y: [5, 25, 50, 100] },
      expected: {
        label: "O(n)",
        x: ["10", "37", "63", "90"],
        y: [0, 20, 55, 95],
      },
      table: { headers: ["#"], rows: [["1"]] },
      bars: { titles: ["1"], data: [1] },
    },
    width: 48,
    height: 14,
  });

  const strippedLines = lines.map((line) => stripAnsi(line));
  const legendText = strippedLines.slice(-2).join(" ");

  assert.match(legendText, /Legend:/);
  assert.match(legendText, /measured/);
  assert.match(legendText, /expected O\(n\)/);
});

test("renderComparisonLineChart appends a colored legend for compared algorithms", () => {
  const lines = renderComparisonLineChart({
    chart: {
      title: "Stack Push comparison",
      notes: [],
      series: [
        { title: "Array Push", x: ["10", "40", "90"], y: [8, 40, 100] },
        { title: "Linked List Push", x: ["10", "40", "90"], y: [5, 28, 80] },
        { title: "Deque Push", x: ["10", "40", "90"], y: [4, 24, 70] },
      ],
      table: { headers: ["algorithm"], rows: [["Array Push"]] },
      bars: { titles: ["1"], data: [1] },
    },
    width: 56,
    height: 14,
  });

  const strippedLines = lines.map((line) => stripAnsi(line));
  const legendText = strippedLines.slice(-3).join(" ");

  assert.match(legendText, /Legend:/);
  assert.match(legendText, /Array Push/);
  assert.match(legendText, /Linked List Push/);
  assert.match(legendText, /Deque Push/);
});

test("renderBarChart appends a colored legend for the bar meaning", () => {
  const lines = renderBarChart({
    titles: ["1", "2", "3"],
    data: [5, 25, 50],
    width: 48,
    height: 10,
    color: "blue",
    legendEntries: [
      { color: "blue", label: "measured ms per sample", swatch: "█" },
    ],
  });

  const strippedLines = lines.map((line) => stripAnsi(line));
  const legendText = strippedLines.slice(-2).join(" ");

  assert.match(legendText, /Legend:/);
  assert.match(legendText, /measured ms per sample/);
});

test("renderBarChart packs forty samples into two-character slots", () => {
  const lines = renderBarChart({
    titles: Array.from({ length: 40 }, (_, index) => String(index + 1)),
    data: Array.from({ length: 40 }, () => 1),
    width: 120,
    height: 6,
    color: "blue",
  }).map((line) => stripAnsi(line));

  assert.ok(lines.some((line) => line.includes("██ ██ ██")));
  assert.ok(lines.some((line) => line.includes("1") && line.includes("40")));
});
