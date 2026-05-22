import { getAiReviewIssue } from "@/ai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import type { AiReviewConfig, AiReviewProvider } from "@/ai/types";
import type {
  DashboardAiStatus,
  TimedJsonResponse,
} from "@/app/services/system/monitorTypes";

export const isLocalOllamaBaseUrl = (baseURL: string): boolean => {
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

export const isCloudOllamaBaseUrl = (baseURL: string): boolean => {
  try {
    return new URL(baseURL).hostname === "ollama.com";
  } catch {
    return false;
  }
};

const stripTrailingSlash = (baseURL: string): string => {
  return baseURL.replace(/\/$/, "");
};

export const toOllamaNativeBaseUrl = (baseURL: string): string => {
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

export const resolveDashboardAiProvider = (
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

export const buildAiServiceFailureDetail = (options: {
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

export const buildModelUnavailableDetail = (config: AiReviewConfig): string => {
  if (isLocalOllamaBaseUrl(config.baseURL)) {
    return `Local Ollama model ${config.model} is not installed. Run ollama pull ${config.model}.`;
  }

  if (resolveDashboardAiProvider(config) === "ollama") {
    return `Cloud model ${config.model} is unavailable. Switch to an accessible model or upgrade the provider plan.`;
  }

  return `Model ${config.model} is unavailable on this gateway. Choose a listed model.`;
};

export const applyAiReviewIssue = (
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

export const parseOllamaModelAvailability = (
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

export const timedFetchJson = async (
  url: string,
  options: {
    fetchImpl: typeof fetch;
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
