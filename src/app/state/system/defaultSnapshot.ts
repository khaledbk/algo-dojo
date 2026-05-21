import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";

export const createDefaultSystemSnapshot = (): DashboardSystemSnapshot => {
  return {
    updatedAt: 0,
    cpu: {
      label: "CPU",
      percent: null,
      detail: "uninitialized",
    },
    ram: {
      label: "RAM",
      percent: null,
      detail: "uninitialized",
    },
    gpu: {
      label: "GPU",
      percent: null,
      detail: "uninitialized",
    },
    disk: {
      label: "Disk",
      percent: null,
      detail: "uninitialized",
    },
    ai: {
      enabled: false,
      provider: "openai-compatible",
      model: "uninitialized",
      baseURL: "",
      reachable: false,
      loaded: null,
      modelAvailable: null,
      loadedCount: 0,
      latencyMs: null,
      gpuMemoryBytes: null,
      detail: "uninitialized",
    },
  };
};
