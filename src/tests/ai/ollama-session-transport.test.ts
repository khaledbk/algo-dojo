import assert from "node:assert/strict";
import test from "node:test";
import { OllamaNativeSessionTransport } from "@/ai/transport/ollama";
import type { AiReviewConfig } from "@/ai/types";

const config: AiReviewConfig = {
  provider: "ollama-local",
  baseURL: "http://127.0.0.1:11434/api",
  model: "qwen3.5:0.8b",
  timeoutMs: 30000,
  apiKey: "ollama",
  enabled: true,
};

test("ollama native session transport disables thinking for buffered assistant calls", async () => {
  let capturedBody: Record<string, unknown> | undefined;

  const transport = new OllamaNativeSessionTransport(
    config,
    async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;

      return new Response(
        JSON.stringify({
          message: { content: "Grounded answer" },
          done: true,
          done_reason: "stop",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    },
  );

  const answer = await transport.generate({
    systemPrompt: "system",
    userPrompt: "user",
  });

  assert.equal(answer, "Grounded answer");
  assert.equal(capturedBody?.think, false);
  assert.equal(capturedBody?.stream, false);
});

test("ollama native session transport disables thinking for streamed assistant calls", async () => {
  let capturedBody: Record<string, unknown> | undefined;

  const transport = new OllamaNativeSessionTransport(
    config,
    async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;

      return new Response(
        [
          JSON.stringify({ message: { content: "Grounded" }, done: false }),
          JSON.stringify({
            message: { content: " answer" },
            done: false,
          }),
          JSON.stringify({
            message: { content: "" },
            done: true,
            done_reason: "stop",
          }),
        ].join("\n"),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    },
  );

  const events: string[] = [];
  const answer = await transport.stream(
    {
      systemPrompt: "system",
      userPrompt: "user",
    },
    (event) => {
      if (event.type === "answer-delta") {
        events.push(event.text);
      }
    },
  );

  assert.equal(answer, "Grounded answer");
  assert.deepEqual(events, ["Grounded", " answer"]);
  assert.equal(capturedBody?.think, false);
  assert.equal(capturedBody?.stream, true);
});
