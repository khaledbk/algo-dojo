import assert from "node:assert/strict";
import test from "node:test";
import { buildBenchmarkAssistantPrompt } from "@/ai/assistant/benchmark/prompt";
import { buildRunAssistantPrompt } from "@/ai/assistant/run/prompt";

const capabilities = {
  citations: true,
  sourceQuotes: true,
  reasoningSignals: true,
  streaming: true,
} as const;

test("run assistant prompt allows grounded elaboration for named screen concepts", () => {
  const prompt = buildRunAssistantPrompt({
    capabilities,
    contextPacket: {
      sessionKey: "run-1",
      title: "Read · Abstract Factory",
      sections: [
        {
          id: "learning-notes",
          title: "Learning notes",
          text: "Look for the SRP, OCP, and DIP principles applied here.",
          citable: true,
          quoteable: true,
        },
      ],
    },
    history: [],
    question: {
      rawInput: "what do SRP OCP and DIP principles mean?",
      normalizedInput: "what do SRP OCP and DIP principles mean?",
    },
  });

  assert.match(
    prompt.systemPrompt,
    /broader general knowledge[\s\S]*named or evidenced in the current run screen/i,
  );
  assert.match(
    prompt.systemPrompt,
    /do not introduce entirely unrelated topics/i,
  );
  assert.match(
    prompt.systemPrompt,
    /tie the explanation back to how it is used in the cited sections/i,
  );
});

test("benchmark assistant prompt allows grounded elaboration for named screen concepts", () => {
  const prompt = buildBenchmarkAssistantPrompt({
    capabilities,
    contextPacket: {
      sessionKey: "benchmark-1",
      title: "Bubble Sort",
      sections: [
        {
          id: "complexity-summary",
          title: "Complexity summary",
          text: "Expected growth: O(n²)",
          citable: true,
          quoteable: true,
        },
      ],
    },
    history: [],
    question: {
      rawInput: "explain why O(n²) appears here",
      normalizedInput: "explain why O(n²) appears here",
    },
  });

  assert.match(
    prompt.systemPrompt,
    /broader general knowledge[\s\S]*named or evidenced in the current benchmark screen/i,
  );
  assert.match(
    prompt.systemPrompt,
    /do not introduce entirely unrelated topics/i,
  );
  assert.match(
    prompt.systemPrompt,
    /tie the explanation back to how it is used in the cited sections/i,
  );
});
