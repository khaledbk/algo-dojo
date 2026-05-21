import assert from "node:assert/strict";
import test from "node:test";
import { buildBenchmarkAssistantSection } from "@/app/services/benchmarks/assistant/transcript";

const stripAnsi = (value: string): string => {
  // eslint-disable-next-line no-control-regex
  return value.replace(/\u001b\[[0-9;]*m/g, "");
};

test("benchmark assistant transcript uses a single separator", () => {
  const lines = buildBenchmarkAssistantSection({
    turns: [
      {
        candidate: "what does quadratic mean?",
        answer: "It means the trend follows n squared.",
      },
    ],
  });

  assert.deepEqual(lines.map(stripAnsi), [
    "",
    "── Ai Assistant ──",
    "",
    "[candidate]: what does quadratic mean?",
    "[ai-assistant]: It means the trend follows n squared.",
  ]);
});

test("benchmark assistant transcript shows the pending status inline", () => {
  const lines = buildBenchmarkAssistantSection({
    turns: [],
    pendingTurn: {
      candidate: "help me understand",
      answer: "",
      statusLabel: "Thinking...",
    },
  });

  assert.deepEqual(lines.map(stripAnsi), [
    "",
    "── Ai Assistant ──",
    "",
    "[candidate]: help me understand",
    "[ai-assistant]: Thinking...",
  ]);
});

test("benchmark assistant transcript highlights source tags", () => {
  const lines = buildBenchmarkAssistantSection({
    turns: [
      {
        candidate: "why did it spike?",
        answer: "Because the chart bends [source:complexity-summary].",
      },
    ],
  });

  assert.match(
    lines[4] ?? "",
    // eslint-disable-next-line no-control-regex
    /\u001b\[[0-9;]*m\[source:complexity-summary\]\u001b\[[0-9;]*m/,
  );
});
