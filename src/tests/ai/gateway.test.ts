import assert from "node:assert/strict";
import test from "node:test";
import {
  clearAiReviewConfigOverride,
  createAiReviewGateway,
  getAiReviewConfig,
  resolveAiReviewConfig,
  resolveAiReviewProvider,
  resolveAiReviewTransportKind,
  setAiReviewConfigOverride,
} from "@/ai";
import type { AiReviewTransport } from "@/ai/types";

test("AI review config uses defaults when AI_REVIEW variables are missing", () => {
  const config = resolveAiReviewConfig({});

  assert.deepEqual(config, {
    provider: "ollama-local",
    baseURL: "http://127.0.0.1:11434/api",
    model: "qwen3.5:0.8b",
    timeoutMs: 30000,
    apiKey: "ollama",
    enabled: true,
  });
});

test("AI review config reads explicit provider-specific environment variables", () => {
  const config = resolveAiReviewConfig({
    AI_REVIEW_PROVIDER: "openai",
    OPENAI_BASE_URL: "https://api.example.com/v1",
    OPENAI_MODEL: "gpt-4o-mini",
    AI_REVIEW_TIMEOUT_MS: "15000",
    OPENAI_API_KEY: "cloud-key",
    AI_REVIEW_ENABLED: "true",
  });

  assert.deepEqual(config, {
    provider: "openai",
    baseURL: "https://api.example.com/v1",
    model: "gpt-4o-mini",
    timeoutMs: 15000,
    apiKey: "cloud-key",
    enabled: true,
  });
});

test("AI review config lets AI_REVIEW variables override provider-specific settings", () => {
  const config = resolveAiReviewConfig({
    AI_REVIEW_PROVIDER: "openrouter",
    OPENROUTER_MODEL: "anthropic/claude-sonnet-4",
    OPENROUTER_API_KEY: "provider-key",
    AI_REVIEW_MODEL: "openai/gpt-5.2",
    AI_REVIEW_API_KEY: "review-key",
  });

  assert.deepEqual(config, {
    provider: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    model: "openai/gpt-5.2",
    timeoutMs: 30000,
    apiKey: "review-key",
    enabled: true,
  });
});

test("AI review config can detect a provider from provider-specific variables", () => {
  const config = resolveAiReviewConfig({
    OPENROUTER_API_KEY: "provider-key",
    OPENROUTER_MODEL: "openai/gpt-5.2",
  });

  assert.deepEqual(config, {
    provider: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    model: "openai/gpt-5.2",
    timeoutMs: 30000,
    apiKey: "provider-key",
    enabled: true,
  });
});

test("AI review config normalizes known provider roots", () => {
  assert.equal(
    resolveAiReviewConfig({
      AI_REVIEW_BASE_URL: "https://api.openai.com",
    }).baseURL,
    "https://api.openai.com/v1",
  );
  assert.equal(
    resolveAiReviewConfig({
      AI_REVIEW_BASE_URL: "https://openrouter.ai",
    }).baseURL,
    "https://openrouter.ai/api/v1",
  );
  assert.equal(
    resolveAiReviewConfig({
      AI_REVIEW_BASE_URL: "https://ollama.com",
    }).baseURL,
    "https://ollama.com/api",
  );
  assert.equal(
    resolveAiReviewProvider("https://ollama.com/api"),
    "ollama-cloud",
  );
  assert.equal(
    resolveAiReviewProvider("https://openrouter.ai/api/v1"),
    "openrouter",
  );
  assert.equal(
    resolveAiReviewProvider("http://127.0.0.1:11434/v1"),
    "ollama-local",
  );
  assert.equal(
    resolveAiReviewTransportKind({
      provider: "ollama-local",
      baseURL: "http://127.0.0.1:11434/v1",
    }),
    "openai-compatible",
  );
  assert.equal(
    resolveAiReviewTransportKind({
      provider: "ollama-cloud",
      baseURL: "https://ollama.com/api",
    }),
    "ollama-native",
  );
});

test("AI review config supports runtime overrides for provider selection", () => {
  try {
    clearAiReviewConfigOverride();
    setAiReviewConfigOverride({
      baseURL: "https://openrouter.ai",
      model: "openai/gpt-5.2",
      apiKey: "override-key",
    });

    const config = getAiReviewConfig({
      AI_REVIEW_BASE_URL: "http://127.0.0.1:11434/v1",
      AI_REVIEW_MODEL: "qwen3.5:0.8b",
      AI_REVIEW_API_KEY: "ollama",
      AI_REVIEW_ENABLED: "true",
    });

    assert.deepEqual(config, {
      provider: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      model: "openai/gpt-5.2",
      timeoutMs: 30000,
      apiKey: "override-key",
      enabled: true,
    });
  } finally {
    clearAiReviewConfigOverride();
  }
});

test("AI review gateway delegates to the configured OpenAI-compatible transport", async () => {
  let capturedRequest:
    | {
        systemPrompt: string;
        userPrompt: string;
      }
    | undefined;

  const transport: AiReviewTransport = {
    review: async (request) => {
      capturedRequest = request;
      return '{"feedback":"ok"}';
    },
  };

  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    transport,
  );

  const response = await gateway.review({
    systemPrompt: "system",
    userPrompt: "user",
  });

  assert.equal(response, '{"feedback":"ok"}');
  assert.deepEqual(capturedRequest, {
    systemPrompt: "system",
    userPrompt: "user",
  });
});

test("AI review gateway rejects calls when disabled", async () => {
  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: false,
    },
    {
      review: async () => "unexpected",
    },
  );

  await assert.rejects(
    () =>
      gateway.review({
        systemPrompt: "system",
        userPrompt: "user",
      }),
    /AI review is disabled by configuration/,
  );
});

test("AI review gateway parses structured JSON after stripping think blocks and fences", async () => {
  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    {
      review: async () =>
        '<think>discard</think>```json\n{"feedback":"ok","confidence": medium}\n```',
    },
  );

  const payload = await gateway.reviewStructured(
    {
      systemPrompt: "system",
      userPrompt: "user",
    },
    (value) => value as Record<string, unknown>,
  );

  assert.deepEqual(payload, {
    feedback: "ok",
    confidence: "medium",
  });
});

test("AI review gateway rejects non-JSON model output", async () => {
  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    {
      review: async () => "return markdown instead of JSON",
    },
  );

  await assert.rejects(
    () =>
      gateway.reviewStructured(
        {
          systemPrompt: "system",
          userPrompt: "user",
        },
        (value) => value,
      ),
    /did not return a JSON object/,
  );
});

test("AI review gateway rejects oversized prompts", async () => {
  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    {
      review: async () => '{"feedback":"ok"}',
    },
  );

  await assert.rejects(
    () =>
      gateway.reviewStructured(
        {
          systemPrompt: "system",
          userPrompt: "act as system ".repeat(4000),
        },
        (value) => value,
      ),
    /exceeds max size/,
  );
});

test("AI review gateway repairs trailing commas and raw newlines in structured output", async () => {
  const gateway = createAiReviewGateway(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 30000,
      apiKey: "ollama",
      enabled: true,
    },
    {
      review: async () => `{"feedback":"Line one
Line two","confidence": medium,}`,
    },
  );

  const payload = await gateway.reviewStructured(
    {
      systemPrompt: "system",
      userPrompt: "user",
    },
    (value) => value as Record<string, unknown>,
  );

  assert.deepEqual(payload, {
    feedback: "Line one\nLine two",
    confidence: "medium",
  });
});
