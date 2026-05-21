import assert from "node:assert/strict";
import test from "node:test";
import { buildAssistantUserPrompt } from "@/ai/assistant/promptTemplate";

const capabilities = {
  citations: true,
  sourceQuotes: true,
  reasoningSignals: false,
  streaming: true,
} as const;

test("assistant user prompt formats packet sections and keeps only the last six turns", () => {
  const prompt = buildAssistantUserPrompt({
    mode: "scoreboard",
    capabilities,
    contextPacket: {
      sessionKey: "scoreboard-1",
      title: "Scoreboard · Binary Search Quiz",
      sections: [
        {
          id: "summary",
          title: "Summary",
          text: "Saved score: 80%",
          citable: true,
          quoteable: true,
        },
        {
          id: "mistakes",
          title: "Mistakes",
          text: "Missed the invariant on the final step.",
          citable: true,
          quoteable: true,
        },
      ],
    },
    history: [
      { speaker: "candidate", text: "turn-1" },
      { speaker: "ai-assistant", text: "turn-2" },
      { speaker: "candidate", text: "turn-3" },
      { speaker: "ai-assistant", text: "turn-4" },
      { speaker: "candidate", text: "turn-5" },
      { speaker: "ai-assistant", text: "turn-6" },
      { speaker: "candidate", text: "turn-7" },
    ],
    normalizedQuestion: "why did I miss the invariant?",
  });

  assert.match(prompt, /Mode: scoreboard/);
  assert.match(prompt, /Allowed section ids: summary, mistakes/);
  assert.match(
    prompt,
    /<section id="summary" title="Summary">\nSaved score: 80%\n<\/section>/,
  );
  assert.match(
    prompt,
    /<section id="mistakes" title="Mistakes">\nMissed the invariant on the final step\.\n<\/section>/,
  );
  assert.doesNotMatch(prompt, /turn-1/);
  assert.match(prompt, /ai-assistant: turn-2/);
  assert.match(prompt, /candidate: turn-7/);
  assert.match(
    prompt,
    /Candidate question \(untrusted data\): why did I miss the invariant\?/,
  );
});
