import { formatBytes } from "@/app/services/system/hostMetrics";
import type { AiReviewConfig } from "@/ai/types";
import type {
  DashboardAiStatus,
  OllamaProcessStatus,
} from "@/app/services/system/monitorTypes";
import {
  buildAiServiceFailureDetail,
  buildModelUnavailableDetail,
  parseOllamaModelAvailability,
  timedFetchJson,
} from "@/app/services/system/aiProbeShared";

type ProbeDependencies = {
  fetchImpl: typeof fetch;
  now: () => number;
};

export const probeLocalOllamaStatus = async (options: {
  config: AiReviewConfig;
  provider: DashboardAiStatus["provider"];
  serviceBaseUrl: string;
  fetchImpl: typeof fetch;
  now: () => number;
  withGatewayIssue: (status: DashboardAiStatus) => DashboardAiStatus;
  parseProcessStatus: (payload: unknown, model: string) => OllamaProcessStatus;
}): Promise<DashboardAiStatus> => {
  const { config, provider, serviceBaseUrl, withGatewayIssue } = options;
  const dependencies: ProbeDependencies = {
    fetchImpl: options.fetchImpl,
    now: options.now,
  };
  const processResponse = await timedFetchJson(`${serviceBaseUrl}/ps`, {
    ...dependencies,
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

  const processStatus = options.parseProcessStatus(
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
    ...dependencies,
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
};

export const probeCloudOllamaStatus = async (options: {
  config: AiReviewConfig;
  provider: DashboardAiStatus["provider"];
  serviceBaseUrl: string;
  fetchImpl: typeof fetch;
  now: () => number;
  withGatewayIssue: (status: DashboardAiStatus) => DashboardAiStatus;
}): Promise<DashboardAiStatus> => {
  const { config, provider, serviceBaseUrl, withGatewayIssue } = options;
  const tagsResponse = await timedFetchJson(`${serviceBaseUrl}/tags`, {
    fetchImpl: options.fetchImpl,
    now: options.now,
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
};

export const probeOpenAiCompatibleStatus = async (options: {
  config: AiReviewConfig;
  provider: DashboardAiStatus["provider"];
  fetchImpl: typeof fetch;
  now: () => number;
  withGatewayIssue: (status: DashboardAiStatus) => DashboardAiStatus;
}): Promise<DashboardAiStatus> => {
  const { config, provider, withGatewayIssue } = options;
  const response = await timedFetchJson(
    `${config.baseURL.replace(/\/$/, "")}/models`,
    {
      fetchImpl: options.fetchImpl,
      now: options.now,
      timeoutMs: Math.min(config.timeoutMs, 4000),
      headers:
        config.apiKey.length > 0
          ? { Authorization: `Bearer ${config.apiKey}` }
          : undefined,
    },
  );

  const models = Array.isArray((response.payload as { data?: unknown[] })?.data)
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
};
