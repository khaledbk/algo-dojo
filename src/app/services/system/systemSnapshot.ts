import { formatBytes } from "@/app/services/system/hostMetrics";
import type {
  DashboardAiStatus,
  DashboardSystemSnapshot,
} from "@/app/services/system/monitorTypes";

export const buildSystemSnapshot = (options: {
  cpuPercent: number | null;
  ramPercent: number;
  ramUsedBytes: number;
  ramTotalBytes: number;
  diskPercent: number | null;
  diskAvailableBytes: number | null;
  gpuPercent: number | null;
  ai: DashboardAiStatus;
  now: number;
}): DashboardSystemSnapshot => {
  const gpuDetailParts: string[] = [];
  if (options.ai.gpuMemoryBytes !== null) {
    gpuDetailParts.push(`VRAM ${formatBytes(options.ai.gpuMemoryBytes)}`);
  }
  if (options.gpuPercent === null) {
    gpuDetailParts.push(
      options.ai.loaded === true
        ? "busy (host metric unavailable)"
        : "host metric unavailable",
    );
  }

  return {
    updatedAt: options.now,
    cpu: {
      label: "CPU",
      percent: options.cpuPercent,
      detail:
        options.cpuPercent === null
          ? "Sampling…"
          : `${options.cpuPercent}% busy`,
    },
    ram: {
      label: "RAM",
      percent: options.ramPercent,
      detail: `${formatBytes(options.ramUsedBytes)} / ${formatBytes(options.ramTotalBytes)}`,
    },
    gpu: {
      label: "GPU",
      percent: options.gpuPercent,
      detail: gpuDetailParts.join(" · ") || "Idle",
    },
    disk: {
      label: "Disk",
      percent: options.diskPercent,
      detail:
        options.diskAvailableBytes === null
          ? "Unavailable"
          : `${formatBytes(options.diskAvailableBytes)} free`,
    },
    ai: options.ai,
  };
};
