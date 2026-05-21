import assert from "node:assert/strict";
import test from "node:test";
import { buildBenchmarkAssistantContextPacket } from "@/ai/assistant/benchmark/context";

test("benchmark assistant context packet groups lesson lines by heading", () => {
  const packet = buildBenchmarkAssistantContextPacket({
    lessonLines: [
      "const answer = 42;",
      "",
      "── Learning notes ──",
      "Use the chart to compare growth.",
      "── Complexity summary ──",
      "Graph shape rendered: O(n)",
    ],
    sessionKey: "session-1",
    title: "Two Sum",
  });

  assert.equal(packet.title, "Two Sum");
  assert.deepEqual(
    packet.sections.map((section) => section.id),
    ["overview", "learning-notes", "complexity-summary"],
  );
});
