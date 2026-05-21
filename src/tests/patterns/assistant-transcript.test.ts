import assert from "node:assert/strict";
import test from "node:test";
import { buildPatternAssistantSection } from "@/app/services/patterns/assistant/transcript";

const stripAnsi = (value: string): string => {
  // eslint-disable-next-line no-control-regex
  return value.replace(/\u001b\[[0-9;]*m/g, "");
};

test("run assistant transcript uses a single separator", () => {
  const lines = buildPatternAssistantSection({
    turns: [
      {
        candidate: "what does the run show?",
        answer: "It renders the light and dark widgets.",
      },
    ],
  });

  assert.deepEqual(lines.map(stripAnsi), [
    "",
    "── Ai Assistant ──",
    "",
    "[candidate]: what does the run show?",
    "[ai-assistant]: It renders the light and dark widgets.",
  ]);
});

test("run assistant transcript shows the pending status inline", () => {
  const lines = buildPatternAssistantSection({
    turns: [],
    pendingTurn: {
      candidate: "explain the factory",
      answer: "",
      statusLabel: "Thinking...",
    },
  });

  assert.deepEqual(lines.map(stripAnsi), [
    "",
    "── Ai Assistant ──",
    "",
    "[candidate]: explain the factory",
    "[ai-assistant]: Thinking...",
  ]);
});

test("run assistant transcript highlights source tags", () => {
  const lines = buildPatternAssistantSection({
    turns: [
      {
        candidate: "when do I use it?",
        answer: "The screen only defines the contract [source:details].",
      },
    ],
  });

  assert.match(
    lines[4] ?? "",
    // eslint-disable-next-line no-control-regex
    /\u001b\[[0-9;]*m\[source:details\]\u001b\[[0-9;]*m/,
  );
});
