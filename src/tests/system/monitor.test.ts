import assert from "node:assert/strict";
import test from "node:test";
import { clearAiReviewIssue, createAiReviewGateway } from "@/ai";
import {
  calculateCpuUsage,
  parseOllamaProcessStatus,
  probeAiServiceStatus,
  type CpuTimesSample,
} from "@/app/services/system/monitor";

test("calculateCpuUsage uses cpu deltas instead of raw totals", () => {
  const previous: CpuTimesSample[] = [
    { idle: 100, total: 200 },
    { idle: 80, total: 200 },
  ];
  const current: CpuTimesSample[] = [
    { idle: 130, total: 260 },
    { idle: 120, total: 260 },
  ];

  assert.equal(calculateCpuUsage(previous, current), 42);
});

test("parseOllamaProcessStatus marks the configured model as loaded", () => {
  const status = parseOllamaProcessStatus(
    {
      models: [
        {
          name: "qwen3.5:0.8b",
          size_vram: 2_147_483_648,
        },
      ],
    },
    "qwen3.5:0.8b",
  );

  assert.equal(status.loaded, true);
  assert.equal(status.loadedCount, 1);
  assert.equal(status.gpuMemoryBytes, 2_147_483_648);
});

test("probeAiServiceStatus reports an installed but idle Ollama model", async () => {
  const requests: string[] = [];
  const status = await probeAiServiceStatus(
    {
      provider: "openai-compatible",
      baseURL: "http://127.0.0.1:11434/v1",
      model: "qwen3.5:0.8b",
      timeoutMs: 2000,
      apiKey: "ollama",
      enabled: true,
    },
    {
      fetchImpl: async (input) => {
        const url = String(input);
        requests.push(url);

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
          tick += 40;
          return tick;
        };
      })(),
    },
  );

  assert.deepEqual(requests, [
    "http://127.0.0.1:11434/api/ps",
    "http://127.0.0.1:11434/api/tags",
  ]);
  assert.equal(status.provider, "ollama");
  assert.equal(status.reachable, true);
  assert.equal(status.loaded, false);
  assert.equal(status.modelAvailable, true);
  assert.match(status.detail, /installed/i);
  assert.equal(status.latencyMs, 40);
});

test("probeAiServiceStatus treats ollama.com/api as a cloud Ollama endpoint", async () => {
  const requests: string[] = [];
  let authorizationHeader: string | null = null;

  const status = await probeAiServiceStatus(
    {
      provider: "ollama-cloud",
      baseURL: "https://ollama.com/api",
      model: "gpt-oss:120b",
      timeoutMs: 2000,
      apiKey: "cloud-key",
      enabled: true,
    },
    {
      fetchImpl: async (input, init) => {
        const url = String(input);
        requests.push(url);
        authorizationHeader =
          typeof init?.headers === "object" && init.headers !== null
            ? String(
                (init.headers as Record<string, string>).Authorization ?? "",
              )
            : null;

        if (url.endsWith("/api/tags")) {
          return Response.json({
            models: [{ name: "gpt-oss:120b" }],
          });
        }

        throw new Error(`Unexpected URL: ${url}`);
      },
      now: (() => {
        let tick = 0;
        return () => {
          tick += 25;
          return tick;
        };
      })(),
    },
  );

  assert.deepEqual(requests, ["https://ollama.com/api/tags"]);
  assert.equal(authorizationHeader, "Bearer cloud-key");
  assert.equal(status.provider, "ollama");
  assert.equal(status.reachable, true);
  assert.equal(status.loaded, null);
  assert.equal(status.modelAvailable, true);
  assert.match(status.detail, /cloud api reachable/i);
  assert.equal(status.latencyMs, 25);
});

test("probeAiServiceStatus reports subscription-required cloud failures as reachable but blocked", async () => {
  const status = await probeAiServiceStatus(
    {
      provider: "ollama-cloud",
      baseURL: "https://ollama.com/api",
      model: "glm-5",
      timeoutMs: 2000,
      apiKey: "cloud-key",
      enabled: true,
    },
    {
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
          tick += 30;
          return tick;
        };
      })(),
    },
  );

  assert.equal(status.provider, "ollama");
  assert.equal(status.reachable, true);
  assert.equal(status.loaded, null);
  assert.match(status.detail, /subscription required/i);
  assert.match(status.detail, /glm-5/i);
});

test("probeAiServiceStatus overlays the last AI review issue on an otherwise healthy probe", async () => {
  const config = {
    provider: "ollama-cloud",
    baseURL: "https://ollama.com/api",
    model: "glm-5",
    timeoutMs: 2000,
    apiKey: "cloud-key",
    enabled: true,
  } as const;

  try {
    clearAiReviewIssue();

    const gateway = createAiReviewGateway(config, {
      review: async () => {
        throw new Error(
          "Ollama review request failed with status 403: this model requires a subscription, upgrade for access: https://ollama.com/upgrade",
        );
      },
    });

    await assert.rejects(
      () =>
        gateway.review({
          systemPrompt: "Reply with JSON only.",
          userPrompt: "Return {}",
        }),
      /subscription/i,
    );

    const status = await probeAiServiceStatus(config, {
      fetchImpl: async () => {
        return Response.json({
          models: [{ name: "glm-5" }],
        });
      },
      now: (() => {
        let tick = 0;
        return () => {
          tick += 20;
          return tick;
        };
      })(),
    });

    assert.equal(status.reachable, true);
    assert.equal(status.modelAvailable, true);
    assert.match(status.detail, /subscription required/i);
    assert.match(status.detail, /glm-5/i);
  } finally {
    clearAiReviewIssue();
  }
});
