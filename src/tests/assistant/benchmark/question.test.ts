import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeBenchmarkAssistantPreview,
  parseBenchmarkAssistantQuestion,
} from "@/ai/assistant/benchmark/question";

test("benchmark assistant question strips ansi and control characters", () => {
  const question = parseBenchmarkAssistantQuestion(
    "\u001b[32mWhy did size 5 jump?\u001b[0m\u0007",
  );

  assert.equal(question.normalizedInput, "Why did size 5 jump?");
  assert.equal(
    normalizeBenchmarkAssistantPreview("\u001b[36mhi\u001b[0m\u0007"),
    "hi",
  );
});

test("benchmark assistant question rejects empty input", () => {
  assert.throws(() => parseBenchmarkAssistantQuestion("   \n  "));
});
