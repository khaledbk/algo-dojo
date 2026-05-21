import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeRunAssistantPreview,
  parseRunAssistantQuestion,
} from "@/ai/assistant/run/question";

test("run assistant question strips ansi and control characters", () => {
  const question = parseRunAssistantQuestion(
    "\u001b[32mExplain the run output\u001b[0m\u0007",
  );

  assert.equal(question.normalizedInput, "Explain the run output");
  assert.equal(
    normalizeRunAssistantPreview("\u001b[36mhi\u001b[0m\u0007"),
    "hi",
  );
});

test("run assistant question rejects empty input", () => {
  assert.throws(() => parseRunAssistantQuestion("   \n  "));
});
