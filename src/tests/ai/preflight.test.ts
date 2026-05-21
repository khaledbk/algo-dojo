import assert from "node:assert/strict";
import test from "node:test";
import { createAiReviewGateway } from "@/ai";
import {
  clearAiReviewStartupPreflight,
  createAiReviewSessionGateway,
  ensureAiReviewStartupPreflight,
  rememberAiReviewStartupPreflight,
  runAiReviewStartupPreflight,
} from "@/app/services/system/aiPreflight";

test.afterEach(() => {
  clearAiReviewStartupPreflight();
});

test("AI startup preflight reports ready for an installed local model", async () => {
  const preflight = await runAiReviewStartupPreflight({
    env: {
      AI_REVIEW_PROVIDER: "ollama-local",
      OLLAMA_BASE_URL: "http://127.0.0.1:11434/api",
      OLLAMA_MODEL: "qwen3.5:0.8b",
      OLLAMA_API_KEY: "ollama",
      AI_REVIEW_ENABLED: "true",
    },
    fetchImpl: async (input) => {
      const url = String(input);

      if (url.endsWith("/api/ps")) {
        return Response.json({ models: [] });
      }

      if (url.endsWith("/api/tags")) {
        return Response.json({
          models: [{ name: "qwen3.5:0.8b" }],
        });
      }

      throw new Error(`Unexpected URL: ${url}`);
    },
    now: (() => {
      let tick = 0;
      return () => {
        tick += 10;
        return tick;
      };
    })(),
  });

  assert.equal(preflight.mode, "ready");
  assert.match(preflight.summary, /LLM reachable: PASSED/i);
  assert.match(preflight.summary, /ollama-local/i);
  assert.match(preflight.detail, /installed but idle/i);
});

test("AI startup preflight downgrades blocked cloud models to fallback", async () => {
  const preflight = await runAiReviewStartupPreflight({
    env: {
      AI_REVIEW_PROVIDER: "ollama-cloud",
      OLLAMA_BASE_URL: "https://ollama.com/api",
      OLLAMA_MODEL: "glm-5",
      OLLAMA_API_KEY: "cloud-key",
      AI_REVIEW_ENABLED: "true",
    },
    fetchImpl: async () => {
      return new Response(
        JSON.stringify({
          error:
            "this model requires a subscription, upgrade for access: https://ollama.com/upgrade",
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        },
      );
    },
    now: (() => {
      let tick = 0;
      return () => {
        tick += 15;
        return tick;
      };
    })(),
  });

  assert.equal(preflight.mode, "fallback");
  assert.match(preflight.summary, /ollama-cloud/i);
  assert.match(preflight.detail, /subscription required/i);
  assert.match(preflight.detail, /heuristic fallback/i);

  const gateway = createAiReviewSessionGateway(preflight);
  await assert.rejects(
    () =>
      gateway.review({
        systemPrompt: "Reply with JSON only.",
        userPrompt: "Return {}",
      }),
    /subscription required/i,
  );
});

test("AI startup preflight can warm a ready model during app boot", async () => {
  let warmedModel: string | undefined;

  const preflight = await runAiReviewStartupPreflight({
    env: {
      AI_REVIEW_PROVIDER: "ollama-local",
      OLLAMA_BASE_URL: "http://127.0.0.1:11434/api",
      OLLAMA_MODEL: "qwen3.5:0.8b",
      OLLAMA_API_KEY: "ollama",
      AI_REVIEW_ENABLED: "true",
    },
    fetchImpl: async (input) => {
      const url = String(input);

      if (url.endsWith("/api/ps")) {
        return Response.json({ models: [] });
      }

      if (url.endsWith("/api/tags")) {
        return Response.json({
          models: [{ name: "qwen3.5:0.8b" }],
        });
      }

      throw new Error(`Unexpected URL: ${url}`);
    },
    warmup: true,
    warmupReview: async (config) => {
      warmedModel = config.model;
    },
    now: (() => {
      let tick = 0;
      return () => {
        tick += 14;
        return tick;
      };
    })(),
  });

  assert.equal(preflight.mode, "ready");
  assert.equal(warmedModel, "qwen3.5:0.8b");
  assert.match(preflight.detail, /Warm-up request succeeded/i);
});

test("AI startup preflight ignores stale gateway issues when the provider probe is healthy", async () => {
  const config = {
    provider: "openai-compatible",
    baseURL: "http://127.0.0.1:11434/v1",
    model: "qwen3.5:0.8b",
    timeoutMs: 30000,
    apiKey: "ollama",
    enabled: true,
  } as const;

  const staleGateway = createAiReviewGateway(config, {
    review: async () => {
      throw new Error("The AI review model did not return a JSON object.");
    },
  });

  await assert.rejects(
    () =>
      staleGateway.review({
        systemPrompt: "Reply with JSON only.",
        userPrompt: "Return {}",
      }),
    /JSON object/i,
  );

  const preflight = await runAiReviewStartupPreflight({
    env: {
      AI_REVIEW_PROVIDER: "ollama-local",
      OLLAMA_BASE_URL: "http://127.0.0.1:11434/api",
      OLLAMA_MODEL: "qwen3.5:0.8b",
      OLLAMA_API_KEY: "ollama",
      AI_REVIEW_ENABLED: "true",
    },
    fetchImpl: async (input) => {
      const url = String(input);

      if (url.endsWith("/api/ps")) {
        return Response.json({ models: [] });
      }

      if (url.endsWith("/api/tags")) {
        return Response.json({
          models: [{ name: "qwen3.5:0.8b" }],
        });
      }

      throw new Error(`Unexpected URL: ${url}`);
    },
    now: (() => {
      let tick = 0;
      return () => {
        tick += 12;
        return tick;
      };
    })(),
  });

  assert.equal(preflight.mode, "ready");
  assert.match(preflight.detail, /installed but idle/i);
});

test("AI startup preflight can be cached and reused without rerunning", async () => {
  rememberAiReviewStartupPreflight({
    mode: "fallback",
    config: {
      provider: "ollama-cloud",
      baseURL: "https://ollama.com/api",
      model: "glm-5",
      timeoutMs: 30000,
      apiKey: "cloud-key",
      enabled: true,
    },
    status: {
      enabled: true,
      provider: "ollama",
      model: "glm-5",
      baseURL: "https://ollama.com/api",
      reachable: true,
      loaded: null,
      modelAvailable: true,
      loadedCount: 0,
      latencyMs: 25,
      gpuMemoryBytes: null,
      detail: "AI review subscription required for model glm-5.",
    },
    summary: "AI preflight fallback · ollama-cloud · glm-5",
    detail:
      "AI review subscription required for model glm-5. This session will use the local heuristic fallback.",
  });

  const preflight = await ensureAiReviewStartupPreflight({
    warmup: true,
    warmupReview: async () => {
      throw new Error("should not rerun warmup");
    },
  });

  assert.equal(preflight.mode, "fallback");
  assert.match(preflight.detail, /heuristic fallback/i);
});
