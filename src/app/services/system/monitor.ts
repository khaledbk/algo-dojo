import { execFile as execFileCallback } from "node:child_process";
import { statfsSync } from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import {
  getAiReviewConfig,
  getAiReviewIssue,
  resolveAiReviewTransportKind,
} from "@/ai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import type { AiReviewConfig, AiReviewProvider } from "@/ai/types";

const execFile = promisify(execFileCallback);

const DEFAULT_INTERVAL_MS = 2000;
const GPU_PROBE_TIMEOUT_MS = 1200;

type FetchLike = typeof fetch;

type ExecFileLike = (
  file: string,
  args: string[],
  options?: { timeout?: number },
) => Promise<{ stdout: string; stderr: string }>;

type MonitorDependencies = {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: FetchLike;
  now?: () => number;
  execFileImpl?: ExecFileLike;
  platform?: NodeJS.Platform;
};

export type CpuTimesSample = {
  idle: number;
  total: number;
};

export type DashboardUsageMetric = {
  label: string;
  percent: number | null;
  detail: string;
};

export type DashboardAiStatus = {
  enabled: boolean;
  provider: "ollama" | "openai-compatible";
  model: string;
  baseURL: string;
  reachable: boolean;
  loaded: boolean | null;
  modelAvailable: boolean | null;
  loadedCount: number;
  latencyMs: number | null;
  gpuMemoryBytes: number | null;
  detail: string;
};

export type DashboardSystemSnapshot = {
  updatedAt: number;
  cpu: DashboardUsageMetric;
  ram: DashboardUsageMetric;
  gpu: DashboardUsageMetric;
  disk: DashboardUsageMetric;
  ai: DashboardAiStatus;
};

type SystemMonitor = {
  getSnapshot(): DashboardSystemSnapshot;
  refresh(): Promise<DashboardSystemSnapshot>;
  dispose(): void;
};

type OllamaProcessStatus = {
  loaded: boolean;
  loadedCount: number;
  gpuMemoryBytes: number | null;
};

type TimedJsonResponse = {
  ok: boolean;
  status: number;
  latencyMs: number;
  payload: unknown;
};

type AiServiceProbeDependencies = Pick<
  MonitorDependencies,
  "fetchImpl" | "now"
> & {
  includeGatewayIssue?: boolean;
};

const isLocalOllamaBaseUrl = (baseURL: string): boolean => {
  try {
    const parsedBaseURL = new URL(baseURL);
    return (
      (parsedBaseURL.hostname === "127.0.0.1" ||
        parsedBaseURL.hostname === "localhost") &&
      parsedBaseURL.port === "11434"
    );
  } catch {
    return false;
  }
};

const isCloudOllamaBaseUrl = (baseURL: string): boolean => {
  try {
    return new URL(baseURL).hostname === "ollama.com";
  } catch {
    return false;
  }
};

const stripTrailingSlash = (baseURL: string): string => {
  return baseURL.replace(/\/$/, "");
};

const toOllamaNativeBaseUrl = (baseURL: string): string => {
  try {
    const parsedBaseURL = new URL(baseURL);

    if (
      isLocalOllamaBaseUrl(baseURL) ||
      parsedBaseURL.hostname === "ollama.com"
    ) {
      parsedBaseURL.pathname = "/api";
    }

    return stripTrailingSlash(parsedBaseURL.toString());
  } catch {
    return stripTrailingSlash(baseURL);
  }
};

const toDashboardAiProvider = (
  provider: AiReviewProvider,
): DashboardAiStatus["provider"] => {
  return provider === "ollama-local" || provider === "ollama-cloud"
    ? "ollama"
    : "openai-compatible";
};

const resolveDashboardAiProvider = (
  config: AiReviewConfig,
): DashboardAiStatus["provider"] => {
  if (
    isLocalOllamaBaseUrl(config.baseURL) ||
    isCloudOllamaBaseUrl(config.baseURL)
  ) {
    return "ollama";
  }

  return toDashboardAiProvider(config.provider);
};

const readAiServiceErrorMessage = (payload: unknown): string | undefined => {
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }

  const record = payload as Record<string, unknown>;
  const candidates = [record.error, record.detail, record.message];

  for (const value of candidates) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return undefined;
};

const buildAiServiceFailureDetail = (options: {
  status: number;
  payload: unknown;
  model: string;
}): string => {
  const message = readAiServiceErrorMessage(options.payload);
  return formatAiReviewFallbackReason(
    new Error(
      message === undefined
        ? `status ${options.status}`
        : `status ${options.status}: ${message}`,
    ),
    options.model,
  );
};

const buildModelUnavailableDetail = (config: AiReviewConfig): string => {
  if (isLocalOllamaBaseUrl(config.baseURL)) {
    return `Local Ollama model ${config.model} is not installed. Run ollama pull ${config.model}.`;
  }

  if (resolveDashboardAiProvider(config) === "ollama") {
    return `Cloud model ${config.model} is unavailable. Switch to an accessible model or upgrade the provider plan.`;
  }

  return `Model ${config.model} is unavailable on this gateway. Choose a listed model.`;
};

const applyAiReviewIssue = (
  status: DashboardAiStatus,
  config: AiReviewConfig,
): DashboardAiStatus => {
  const detail = getAiReviewIssue(config);

  if (detail === undefined) {
    return status;
  }

  const serviceReachable =
    /subscription required|authentication failed|access was denied/i.test(
      detail,
    ) || status.reachable;

  return {
    ...status,
    reachable: serviceReachable,
    detail,
  };
};

const clampPercent = (value: number): number => {
  return Math.max(0, Math.min(100, Math.round(value)));
};

const formatBytes = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let index = 0;
  let nextValue = value;

  while (nextValue >= 1024 && index < units.length - 1) {
    nextValue /= 1024;
    index += 1;
  }

  const digits = nextValue >= 10 || index === 0 ? 0 : 1;
  return `${nextValue.toFixed(digits)} ${units[index]}`;
};

const captureCpuTimes = (): CpuTimesSample[] => {
  return os.cpus().map((cpu) => {
    const total =
      cpu.times.user +
      cpu.times.nice +
      cpu.times.sys +
      cpu.times.idle +
      cpu.times.irq;
    return {
      idle: cpu.times.idle,
      total,
    };
  });
};

export const calculateCpuUsage = (
  previous: CpuTimesSample[],
  current: CpuTimesSample[],
): number | null => {
  if (previous.length === 0 || previous.length !== current.length) {
    return null;
  }

  let idleDelta = 0;
  let totalDelta = 0;

  for (let index = 0; index < current.length; index += 1) {
    const previousSample = previous[index];
    const currentSample = current[index];
    const cpuTotalDelta = Math.max(
      0,
      currentSample.total - previousSample.total,
    );
    const cpuIdleDelta = Math.max(0, currentSample.idle - previousSample.idle);
    totalDelta += cpuTotalDelta;
    idleDelta += Math.min(cpuIdleDelta, cpuTotalDelta);
  }

  if (totalDelta <= 0) {
    return null;
  }

  return clampPercent(((totalDelta - idleDelta) / totalDelta) * 100);
};

const normalizePositiveNumber = (value: unknown): number | null => {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
};

export const parseOllamaProcessStatus = (
  payload: unknown,
  model: string,
): OllamaProcessStatus => {
  const models = Array.isArray((payload as { models?: unknown[] })?.models)
    ? ((payload as { models: unknown[] }).models as Array<
        Record<string, unknown>
      >)
    : [];

  const activeModel = models.find((entry) => {
    const name = entry.name;
    const loadedModel = entry.model;
    return name === model || loadedModel === model;
  });

  return {
    loaded: activeModel !== undefined,
    loadedCount: models.length,
    gpuMemoryBytes:
      activeModel === undefined
        ? null
        : normalizePositiveNumber(activeModel.size_vram),
  };
};

const parseOllamaModelAvailability = (
  payload: unknown,
  model: string,
): boolean => {
  const models = Array.isArray((payload as { models?: unknown[] })?.models)
    ? ((payload as { models: unknown[] }).models as Array<
        Record<string, unknown>
      >)
    : [];

  return models.some((entry) => entry.name === model || entry.model === model);
};

const timedFetchJson = async (
  url: string,
  options: {
    fetchImpl: FetchLike;
    now: () => number;
    timeoutMs: number;
    headers?: Record<string, string>;
  },
): Promise<TimedJsonResponse> => {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, options.timeoutMs);
  const startedAt = options.now();

  try {
    const response = await options.fetchImpl(url, {
      method: "GET",
      headers: options.headers,
      signal: controller.signal,
    });

    return {
      ok: response.ok,
      status: response.status,
      latencyMs: options.now() - startedAt,
      payload: await response.json().catch(() => null),
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
};

export const probeAiServiceStatus = async (
  config: AiReviewConfig,
  dependencies: AiServiceProbeDependencies = {},
): Promise<DashboardAiStatus> => {
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const now = dependencies.now ?? Date.now;
  const includeGatewayIssue = dependencies.includeGatewayIssue ?? true;
  const providerKind = resolveAiReviewTransportKind(config);
  const provider = resolveDashboardAiProvider(config);
  const isLocalOllama = isLocalOllamaBaseUrl(config.baseURL);
  const withGatewayIssue = (status: DashboardAiStatus): DashboardAiStatus => {
    return includeGatewayIssue ? applyAiReviewIssue(status, config) : status;
  };

  if (!config.enabled) {
    return {
      enabled: false,
      provider,
      model: config.model,
      baseURL: config.baseURL,
      reachable: false,
      loaded: null,
      modelAvailable: null,
      loadedCount: 0,
      latencyMs: null,
      gpuMemoryBytes: null,
      detail: "AI review disabled",
    };
  }

  try {
    if (providerKind === "ollama-native" || isLocalOllama) {
      const serviceBaseUrl = toOllamaNativeBaseUrl(config.baseURL);

      if (isLocalOllama) {
        const processResponse = await timedFetchJson(`${serviceBaseUrl}/ps`, {
          fetchImpl,
          now,
          timeoutMs: Math.min(config.timeoutMs, 4000),
        });

        if (!processResponse.ok) {
          return withGatewayIssue({
            enabled: true,
            provider,
            model: config.model,
            baseURL: config.baseURL,
            reachable: true,
            loaded: false,
            modelAvailable: null,
            loadedCount: 0,
            latencyMs: processResponse.latencyMs,
            gpuMemoryBytes: null,
            detail: buildAiServiceFailureDetail({
              status: processResponse.status,
              payload: processResponse.payload,
              model: config.model,
            }),
          });
        }

        const processStatus = parseOllamaProcessStatus(
          processResponse.payload,
          config.model,
        );

        if (processStatus.loaded) {
          return {
            enabled: true,
            provider,
            model: config.model,
            baseURL: config.baseURL,
            reachable: true,
            loaded: true,
            modelAvailable: true,
            loadedCount: processStatus.loadedCount,
            latencyMs: processResponse.latencyMs,
            gpuMemoryBytes: processStatus.gpuMemoryBytes,
            detail:
              processStatus.gpuMemoryBytes === null
                ? "Model loaded"
                : `Model loaded · VRAM ${formatBytes(processStatus.gpuMemoryBytes)}`,
          };
        }

        const tagsResponse = await timedFetchJson(`${serviceBaseUrl}/tags`, {
          fetchImpl,
          now,
          timeoutMs: Math.min(config.timeoutMs, 4000),
        });

        const modelAvailable = tagsResponse.ok
          ? parseOllamaModelAvailability(tagsResponse.payload, config.model)
          : null;

        return withGatewayIssue({
          enabled: true,
          provider,
          model: config.model,
          baseURL: config.baseURL,
          reachable: true,
          loaded: false,
          modelAvailable,
          loadedCount: processStatus.loadedCount,
          latencyMs: processResponse.latencyMs,
          gpuMemoryBytes: null,
          detail:
            modelAvailable === true
              ? "Model installed but idle"
              : modelAvailable === false
                ? buildModelUnavailableDetail(config)
                : "Service reachable",
        });
      }

      const tagsResponse = await timedFetchJson(`${serviceBaseUrl}/tags`, {
        fetchImpl,
        now,
        timeoutMs: Math.min(config.timeoutMs, 4000),
        headers:
          config.apiKey.length > 0
            ? { Authorization: `Bearer ${config.apiKey}` }
            : undefined,
      });

      const modelAvailable = tagsResponse.ok
        ? parseOllamaModelAvailability(tagsResponse.payload, config.model)
        : null;

      return withGatewayIssue({
        enabled: true,
        provider,
        model: config.model,
        baseURL: config.baseURL,
        reachable: true,
        loaded: null,
        modelAvailable,
        loadedCount: 0,
        latencyMs: tagsResponse.latencyMs,
        gpuMemoryBytes: null,
        detail: tagsResponse.ok
          ? modelAvailable === true
            ? "Cloud API reachable"
            : buildModelUnavailableDetail(config)
          : buildAiServiceFailureDetail({
              status: tagsResponse.status,
              payload: tagsResponse.payload,
              model: config.model,
            }),
      });
    }

    const response = await timedFetchJson(
      `${config.baseURL.replace(/\/$/, "")}/models`,
      {
        fetchImpl,
        now,
        timeoutMs: Math.min(config.timeoutMs, 4000),
        headers:
          config.apiKey.length > 0
            ? { Authorization: `Bearer ${config.apiKey}` }
            : undefined,
      },
    );

    const models = Array.isArray(
      (response.payload as { data?: unknown[] })?.data,
    )
      ? ((response.payload as { data: unknown[] }).data as Array<
          Record<string, unknown>
        >)
      : [];
    const modelAvailable = models.some((entry) => entry.id === config.model);

    return withGatewayIssue({
      enabled: true,
      provider,
      model: config.model,
      baseURL: config.baseURL,
      reachable: true,
      loaded: null,
      modelAvailable,
      loadedCount: 0,
      latencyMs: response.latencyMs,
      gpuMemoryBytes: null,
      detail: response.ok
        ? modelAvailable
          ? "Gateway reachable"
          : buildModelUnavailableDetail(config)
        : buildAiServiceFailureDetail({
            status: response.status,
            payload: response.payload,
            model: config.model,
          }),
    });
  } catch (error) {
    return withGatewayIssue({
      enabled: true,
      provider,
      model: config.model,
      baseURL: config.baseURL,
      reachable: false,
      loaded: false,
      modelAvailable: null,
      loadedCount: 0,
      latencyMs: null,
      gpuMemoryBytes: null,
      detail: formatAiReviewFallbackReason(error, config.model),
    });
  }
};

const parseGpuUsageFromIoreg = (stdout: string): number | null => {
  const patterns = [
    /"Device Utilization %" = (\d+)/i,
    /"GPU Busy" = (\d+)/i,
    /"GPU Utilization" = (\d+)/i,
    /"gpu-core-utilization" = (\d+)/i,
  ];

  for (const pattern of patterns) {
    const match = stdout.match(pattern);
    if (match !== null) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value)) {
        return clampPercent(value);
      }
    }
  }

  return null;
};

const readGpuUsage = async (
  dependencies: Pick<MonitorDependencies, "execFileImpl" | "platform">,
): Promise<number | null> => {
  const platform = dependencies.platform ?? process.platform;
  if (platform !== "darwin") {
    return null;
  }

  try {
    const runner = dependencies.execFileImpl ?? execFile;
    const { stdout } = await runner(
      "ioreg",
      ["-r", "-d", "1", "-w", "0", "-c", "IOAccelerator"],
      { timeout: GPU_PROBE_TIMEOUT_MS },
    );
    return parseGpuUsageFromIoreg(stdout);
  } catch {
    return null;
  }
};

const buildAiPlaceholder = (config: AiReviewConfig): DashboardAiStatus => {
  return {
    enabled: config.enabled,
    provider: resolveDashboardAiProvider(config),
    model: config.model,
    baseURL: config.baseURL,
    reachable: false,
    loaded: null,
    modelAvailable: null,
    loadedCount: 0,
    latencyMs: null,
    gpuMemoryBytes: null,
    detail: config.enabled ? "Checking AI gateway…" : "AI review disabled",
  };
};

const buildSystemSnapshot = (options: {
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

  const getConfig = (): AiReviewConfig => {
    return getAiReviewConfig(options.env);
  };

  const initialConfig = getConfig();

  const initialRamTotalBytes = os.totalmem();
  const initialRamUsedBytes = initialRamTotalBytes - os.freemem();
  const initialRamPercent = clampPercent(
    (initialRamUsedBytes / initialRamTotalBytes) * 100,
  );

  let snapshot = buildSystemSnapshot({
    cpuPercent: null,
    ramPercent: initialRamPercent,
    ramUsedBytes: initialRamUsedBytes,
    ramTotalBytes: initialRamTotalBytes,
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
      const cpuPercent = calculateCpuUsage(previousCpuTimes, currentCpuTimes);
      previousCpuTimes = currentCpuTimes;

      const ramTotalBytes = os.totalmem();
      const ramUsedBytes = ramTotalBytes - os.freemem();
      const ramPercent = clampPercent((ramUsedBytes / ramTotalBytes) * 100);

      let diskPercent: number | null = null;
      let diskAvailableBytes: number | null = null;
      try {
        const diskStats = statfsSync("/", { bigint: true });
        const totalBytes = Number(diskStats.blocks * diskStats.bsize);
        const availableBytes = Number(diskStats.bavail * diskStats.bsize);
        diskAvailableBytes = availableBytes;
        if (totalBytes > 0) {
          diskPercent = clampPercent(
            ((totalBytes - availableBytes) / totalBytes) * 100,
          );
        }
      } catch {
        diskPercent = null;
        diskAvailableBytes = null;
      }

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
        ramPercent,
        ramUsedBytes,
        ramTotalBytes,
        diskPercent,
        diskAvailableBytes,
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
