import { createAiReviewGateway, getAiReviewConfig } from "@/ai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import type {
  AiReviewConfig,
  AiReviewGateway,
  AiReviewTransport,
} from "@/ai/types";
import {
  probeAiServiceStatus,
  type DashboardAiStatus,
} from "@/app/services/system/monitor";

type FetchLike = typeof fetch;

export type AiReviewPreflightMode = "ready" | "fallback" | "disabled";

export type AiReviewStartupPreflight = {
  mode: AiReviewPreflightMode;
  config: AiReviewConfig;
  status: DashboardAiStatus;
  summary: string;
  detail: string;
};

let cachedStartupPreflight: AiReviewStartupPreflight | undefined;

const READY_DETAIL_PATTERNS = [
  /^Model loaded\b/i,
  /^Model installed but idle\b/i,
  /^Cloud API reachable\b/i,
  /^Gateway reachable\b/i,
  /^Service reachable\b/i,
];

const BLOCKING_DETAIL_PATTERNS = [
  /subscription required/i,
  /authentication failed/i,
  /access was denied/i,
  /timed out/i,
  /unavailable/i,
];

const resolveAiReviewPreflightMode = (
  status: DashboardAiStatus,
): AiReviewPreflightMode => {
  if (!status.enabled) {
    return "disabled";
  }

  if (!status.reachable || status.modelAvailable === false) {
    return "fallback";
  }

  if (BLOCKING_DETAIL_PATTERNS.some((pattern) => pattern.test(status.detail))) {
    return "fallback";
  }

  return READY_DETAIL_PATTERNS.some((pattern) => pattern.test(status.detail))
    ? "ready"
    : "fallback";
};

export const buildPreflightSummary = (
  config: AiReviewConfig,
  mode: AiReviewPreflightMode,
): string => {
  const metadata = `${config.provider} (${config.model})`;

  if (mode === "disabled") {
    return `LLM reachable: BYPASSED · ${metadata}`;
  }

  const statusText =
    mode === "ready"
      ? "LLM reachable: PASSED"
      : "LLM reachable: DEGRADED (Using Fallback)";

  return `${statusText} · ${metadata}`;
};

const buildPreflightDetail = (
  status: DashboardAiStatus,
  mode: AiReviewPreflightMode,
): string => {
  if (mode === "disabled") {
    return "AI review is disabled. This session will use the local heuristic fallback.";
  }

  if (mode === "ready") {
    return status.detail;
  }

  return `${status.detail} This session will use the local heuristic fallback.`;
};

const runAiReviewWarmup = async (config: AiReviewConfig): Promise<void> => {
  const gateway = createAiReviewGateway(config);

  await gateway.review({
    systemPrompt: 'Reply with only {"ok":true}',
    userPrompt: 'Return exactly {"ok":true}',
  });
};

export const runAiReviewStartupPreflight = async (
  dependencies: {
    env?: NodeJS.ProcessEnv;
    fetchImpl?: FetchLike;
    now?: () => number;
    warmup?: boolean;
    warmupReview?: (config: AiReviewConfig) => Promise<void>;
  } = {},
): Promise<AiReviewStartupPreflight> => {
  const config = getAiReviewConfig(dependencies.env);
  const status = await probeAiServiceStatus(config, {
    fetchImpl: dependencies.fetchImpl,
    now: dependencies.now,
    includeGatewayIssue: false,
  });
  let mode = resolveAiReviewPreflightMode(status);
  let summary = buildPreflightSummary(config, mode);
  let detail = buildPreflightDetail(status, mode);

  if (mode === "ready" && dependencies.warmup === true) {
    try {
      await (dependencies.warmupReview ?? runAiReviewWarmup)(config);
      detail = `${detail} Warm-up request succeeded.`;
    } catch (error) {
      mode = "fallback";
      summary = buildPreflightSummary(config, mode);
      detail = `${formatAiReviewFallbackReason(error, config.model)} This session will use the local heuristic fallback.`;
    }
  }

  return {
    mode,
    config,
    status,
    summary,
    detail,
  };
};

export const rememberAiReviewStartupPreflight = (
  preflight: AiReviewStartupPreflight,
): AiReviewStartupPreflight => {
  cachedStartupPreflight = preflight;
  return preflight;
};

export const clearAiReviewStartupPreflight = (): void => {
  cachedStartupPreflight = undefined;
};

export const getAiReviewStartupPreflight = ():
  | AiReviewStartupPreflight
  | undefined => {
  return cachedStartupPreflight;
};

export const ensureAiReviewStartupPreflight = async (
  dependencies: Parameters<typeof runAiReviewStartupPreflight>[0] = {},
): Promise<AiReviewStartupPreflight> => {
  if (cachedStartupPreflight !== undefined) {
    return cachedStartupPreflight;
  }

  return rememberAiReviewStartupPreflight(
    await runAiReviewStartupPreflight(dependencies),
  );
};

export const createAiReviewSessionGateway = (
  preflight: AiReviewStartupPreflight,
): AiReviewGateway => {
  if (preflight.mode === "ready") {
    return createAiReviewGateway(preflight.config);
  }

  if (preflight.mode === "disabled") {
    return createAiReviewGateway({
      ...preflight.config,
      enabled: false,
    });
  }

  const blockedTransport: AiReviewTransport = {
    review: async () => {
      throw new Error(preflight.detail);
    },
  };

  return createAiReviewGateway(preflight.config, blockedTransport);
};
