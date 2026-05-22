import { resolveAiReviewTransportKind } from "@/ai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import type { AiReviewConfig } from "@/ai/types";
import {
  applyAiReviewIssue,
  isLocalOllamaBaseUrl,
  resolveDashboardAiProvider,
  toOllamaNativeBaseUrl,
} from "@/app/services/system/aiProbeShared";
import {
  probeCloudOllamaStatus,
  probeLocalOllamaStatus,
  probeOpenAiCompatibleStatus,
} from "@/app/services/system/aiProbeTransport";
import type {
  AiServiceProbeDependencies,
  DashboardAiStatus,
  OllamaProcessStatus,
} from "@/app/services/system/monitorTypes";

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
        return await probeLocalOllamaStatus({
          config,
          provider,
          serviceBaseUrl,
          fetchImpl,
          now,
          withGatewayIssue,
          parseProcessStatus: parseOllamaProcessStatus,
        });
      }

      return await probeCloudOllamaStatus({
        config,
        provider,
        serviceBaseUrl,
        fetchImpl,
        now,
        withGatewayIssue,
      });
    }

    return await probeOpenAiCompatibleStatus({
      config,
      provider,
      fetchImpl,
      now,
      withGatewayIssue,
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

export const buildAiPlaceholder = (
  config: AiReviewConfig,
): DashboardAiStatus => {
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
