import { getAiReviewConfig } from "@/ai";
import {
  buildAiPlaceholder,
  parseOllamaProcessStatus,
  probeAiServiceStatus,
} from "@/app/services/system/aiProbe";
import {
  calculateCpuUsage,
  captureCpuTimes,
  readDiskUsage,
  readGpuUsage,
  readRamUsage,
} from "@/app/services/system/hostMetrics";
import { buildSystemSnapshot } from "@/app/services/system/systemSnapshot";
import type {
  DashboardSystemSnapshot,
  MonitorDependencies,
  SystemMonitor,
} from "@/app/services/system/monitorTypes";

const DEFAULT_INTERVAL_MS = 2000;

export type {
  CpuTimesSample,
  DashboardAiStatus,
  DashboardSystemSnapshot,
  DashboardUsageMetric,
} from "@/app/services/system/monitorTypes";

export { calculateCpuUsage, parseOllamaProcessStatus, probeAiServiceStatus };

export const createSystemMonitor = (
  options: MonitorDependencies & {
    intervalMs?: number;
    onUpdate?: (snapshot: DashboardSystemSnapshot) => void;
  } = {},
): SystemMonitor => {
  const now = options.now ?? Date.now;
  let previousCpuTimes = captureCpuTimes();
  let disposed = false;
  let refreshing = false;

  const getConfig = () => {
    return getAiReviewConfig(options.env);
  };

  const initialConfig = getConfig();
  const initialRam = readRamUsage();

  let snapshot = buildSystemSnapshot({
    cpuPercent: null,
    ramPercent: initialRam.percent,
    ramUsedBytes: initialRam.usedBytes,
    ramTotalBytes: initialRam.totalBytes,
    diskPercent: null,
    diskAvailableBytes: null,
    gpuPercent: null,
    ai: buildAiPlaceholder(initialConfig),
    now: now(),
  });

  const publish = (): void => {
    options.onUpdate?.(snapshot);
  };

  const refresh = async (): Promise<DashboardSystemSnapshot> => {
    if (disposed || refreshing) {
      return snapshot;
    }

    refreshing = true;

    try {
      const config = getConfig();
      const currentCpuTimes = captureCpuTimes();
      const ram = readRamUsage();
      const disk = readDiskUsage();
      const cpuPercent = calculateCpuUsage(previousCpuTimes, currentCpuTimes);
      previousCpuTimes = currentCpuTimes;

      const [gpuPercent, aiStatus] = await Promise.all([
        readGpuUsage({
          execFileImpl: options.execFileImpl,
          platform: options.platform,
        }),
        probeAiServiceStatus(config, {
          fetchImpl: options.fetchImpl,
          now,
        }),
      ]);

      snapshot = buildSystemSnapshot({
        cpuPercent,
        ramPercent: ram.percent,
        ramUsedBytes: ram.usedBytes,
        ramTotalBytes: ram.totalBytes,
        diskPercent: disk.percent,
        diskAvailableBytes: disk.availableBytes,
        gpuPercent,
        ai: aiStatus,
        now: now(),
      });
      publish();
      return snapshot;
    } finally {
      refreshing = false;
    }
  };

  const intervalHandle = setInterval(() => {
    void refresh();
  }, options.intervalMs ?? DEFAULT_INTERVAL_MS);
  intervalHandle.unref?.();

  publish();
  void refresh();

  return {
    getSnapshot() {
      return snapshot;
    },
    refresh,
    dispose() {
      disposed = true;
      clearInterval(intervalHandle);
    },
  };
};
