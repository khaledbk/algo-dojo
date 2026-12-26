import assert from "node:assert/strict";
import test from "node:test";
import { MAX_REVIEW_OUTPUT_TOKENS } from "@/ai/transport/limits";
import { OllamaNativeReviewTransport } from "@/ai/transport/ollama";

test("ollama review transport leaves room for a five-item rubric reply", async () => {
  let capturedBody: { options?: { num_predict?: number } } | undefined;

  const transport = new OllamaNativeReviewTransport(
    {
      provider: "ollama-local",
      baseURL: "http://127.0.0.1:11434/api",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body)) as typeof capturedBody;
      return Response.json({ message: { content: "{}" } });
    },
  );

  await transport.review({ systemPrompt: "system", userPrompt: "user" });

  assert.equal(capturedBody?.options?.num_predict, MAX_REVIEW_OUTPUT_TOKENS);
  assert.ok(MAX_REVIEW_OUTPUT_TOKENS >= 600);
});
