import assert from "node:assert/strict";
import test from "node:test";
import { renderSystemStats } from "@/app/dashboard/shared/systemStats";

const stripDashboardMarkup = (value: string): string => {
  return value
    .replace(/\{open\}/g, "{")
    .replace(/\{close\}/g, "}")
    .replace(/\{[^}]+\}/g, "");
};

test("renderSystemStats shows a compact fix hint for blocked AI models", () => {
  const rendered = renderSystemStats({
    updatedAt: Date.UTC(2026, 4, 16, 12, 0, 0),
    cpu: { label: "CPU", percent: 12, detail: "12% busy" },
    ram: { label: "RAM", percent: 31, detail: "10 GB / 32 GB" },
    gpu: { label: "GPU", percent: null, detail: "host metric unavailable" },
    disk: { label: "Disk", percent: 40, detail: "80 GB free" },
    ai: {
      enabled: true,
      provider: "ollama",
      model: "glm-5",
      baseURL: "https://ollama.com/api",
      reachable: true,
      loaded: null,
      modelAvailable: true,
      loadedCount: 0,
      latencyMs: 120,
      gpuMemoryBytes: null,
      detail:
        "AI review subscription required for model glm-5. Upgrade the provider plan or switch to an accessible model.",
    },
  });

  assert.match(rendered, /sub req/i);
  assert.match(rendered, /upgrade\/switch/i);
  assert.match(rendered, /glm-5/i);
  assert.match(rendered, /blocked/i);
  assert.match(rendered, /net 120ms/i);
});

test("renderSystemStats spreads wide layouts into equal columns and clarifies remote AI readiness", () => {
  const rendered = renderSystemStats(
    {
      updatedAt: Date.UTC(2026, 4, 17, 4, 0, 0),
      cpu: { label: "CPU", percent: 8, detail: "8% busy" },
      ram: { label: "RAM", percent: 99, detail: "18 GB / 18 GB" },
      gpu: { label: "GPU", percent: null, detail: "host metric unavailable" },
      disk: { label: "Disk", percent: 87, detail: "61 GB free" },
      ai: {
        enabled: true,
        provider: "ollama",
        model: "gemma3:27b",
        baseURL: "https://ollama.com/api",
        reachable: true,
        loaded: null,
        modelAvailable: true,
        loadedCount: 0,
        latencyMs: 52,
        gpuMemoryBytes: null,
        detail: "Cloud API reachable",
      },
    },
    { width: 180 },
  );

  const visible = stripDashboardMarkup(rendered);

  assert.equal(visible.length, 180);
  assert.match(visible, /gemma3:27b/);
  assert.match(visible, /cloud/);
  assert.match(visible, /net 52ms/);
  assert.doesNotMatch(visible, /unknown/);
  assert.match(visible, /sample\s+\d{1,2}:\d{2}/i);
  assert.match(visible, /│/);
});
