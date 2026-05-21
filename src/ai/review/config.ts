import { config as loadEnv } from "dotenv";
import type {
  AiReviewConfig,
  AiReviewProvider,
  AiReviewTransportKind,
} from "@/ai/types";

loadEnv();

const DEFAULT_AI_REVIEW_PROVIDER: AiReviewProvider = "ollama-local";
const DEFAULT_OLLAMA_LOCAL_BASE_URL = "http://127.0.0.1:11434/api";
const DEFAULT_OLLAMA_COMPATIBLE_BASE_URL = "http://127.0.0.1:11434/v1";
const DEFAULT_OLLAMA_CLOUD_BASE_URL = "https://ollama.com/api";
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_AI_REVIEW_MODEL = "qwen3.5:0.8b";
const DEFAULT_AI_REVIEW_TIMEOUT_MS = 30000;
const DEFAULT_OLLAMA_LOCAL_API_KEY = "ollama";

const PROVIDER_DEFAULT_BASE_URLS: Record<AiReviewProvider, string> = {
  "ollama-local": DEFAULT_OLLAMA_LOCAL_BASE_URL,
  "ollama-cloud": DEFAULT_OLLAMA_CLOUD_BASE_URL,
  openai: DEFAULT_OPENAI_BASE_URL,
  openrouter: DEFAULT_OPENROUTER_BASE_URL,
  "openai-compatible": DEFAULT_OLLAMA_COMPATIBLE_BASE_URL,
};

const PROVIDER_DEFAULT_API_KEYS: Record<AiReviewProvider, string> = {
  "ollama-local": DEFAULT_OLLAMA_LOCAL_API_KEY,
  "ollama-cloud": "",
  openai: "",
  openrouter: "",
  "openai-compatible": DEFAULT_OLLAMA_LOCAL_API_KEY,
};

const PROVIDER_ENV_KEYS: Record<
  AiReviewProvider,
  {
    baseURL: string[];
    model: string[];
    apiKey: string[];
  }
> = {
  "ollama-local": {
    baseURL: ["OLLAMA_BASE_URL"],
    model: ["OLLAMA_MODEL"],
    apiKey: ["OLLAMA_API_KEY"],
  },
  "ollama-cloud": {
    baseURL: ["OLLAMA_BASE_URL"],
    model: ["OLLAMA_MODEL"],
    apiKey: ["OLLAMA_API_KEY"],
  },
  openai: {
    baseURL: ["OPENAI_BASE_URL"],
    model: ["OPENAI_MODEL"],
    apiKey: ["OPENAI_API_KEY"],
  },
  openrouter: {
    baseURL: ["OPENROUTER_BASE_URL"],
    model: ["OPENROUTER_MODEL"],
    apiKey: ["OPENROUTER_API_KEY"],
  },
  "openai-compatible": {
    baseURL: ["OPENAI_COMPATIBLE_BASE_URL"],
    model: ["OPENAI_COMPATIBLE_MODEL"],
    apiKey: ["OPENAI_COMPATIBLE_API_KEY"],
  },
};

type AiReviewConfigOverride = Partial<AiReviewConfig>;

let configOverride: AiReviewConfigOverride | undefined;

const trimTrailingSlash = (value: string): string => {
  return value.replace(/\/+$/, "");
};

const normalizeUrlString = (value: URL): string => {
  return trimTrailingSlash(value.toString());
};

const trimOptionalString = (value: string | undefined): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length === 0 ? undefined : trimmedValue;
};

const isLocalOllamaHost = (url: URL): boolean => {
  return (
    (url.hostname === "127.0.0.1" || url.hostname === "localhost") &&
    url.port === "11434"
  );
};

export const resolveAiReviewProvider = (baseURL: string): AiReviewProvider => {
  try {
    const parsedBaseURL = new URL(baseURL);

    if (isLocalOllamaHost(parsedBaseURL)) {
      return "ollama-local";
    }

    if (parsedBaseURL.hostname === "ollama.com") {
      return "ollama-cloud";
    }

    if (parsedBaseURL.hostname === "openrouter.ai") {
      return "openrouter";
    }

    if (parsedBaseURL.hostname === "api.openai.com") {
      return "openai";
    }
  } catch {
    return "openai-compatible";
  }

  return "openai-compatible";
};

export const normalizeAiReviewBaseURL = (
  rawBaseURL: string,
  provider?: AiReviewProvider,
): string => {
  const trimmedBaseURL = rawBaseURL.trim();

  if (trimmedBaseURL.length === 0) {
    const fallbackProvider = provider ?? DEFAULT_AI_REVIEW_PROVIDER;
    return PROVIDER_DEFAULT_BASE_URLS[fallbackProvider];
  }

  try {
    const parsedBaseURL = new URL(trimmedBaseURL);
    const normalizedPathname = trimTrailingSlash(parsedBaseURL.pathname);

    if (isLocalOllamaHost(parsedBaseURL)) {
      if (normalizedPathname === "") {
        parsedBaseURL.pathname =
          provider === "openai-compatible" ? "/v1" : "/api";
      }

      return normalizeUrlString(parsedBaseURL);
    }

    if (parsedBaseURL.hostname === "ollama.com") {
      if (normalizedPathname === "") {
        parsedBaseURL.pathname = "/api";
      }

      return normalizeUrlString(parsedBaseURL);
    }

    if (parsedBaseURL.hostname === "openrouter.ai") {
      if (normalizedPathname === "") {
        parsedBaseURL.pathname = "/api/v1";
      } else if (normalizedPathname === "/api") {
        parsedBaseURL.pathname = "/api/v1";
      }

      return normalizeUrlString(parsedBaseURL);
    }

    if (parsedBaseURL.hostname === "api.openai.com") {
      if (normalizedPathname === "") {
        parsedBaseURL.pathname = "/v1";
      }

      return normalizeUrlString(parsedBaseURL);
    }

    return normalizeUrlString(parsedBaseURL);
  } catch {
    return trimTrailingSlash(trimmedBaseURL);
  }
};

export const resolveAiReviewTransportKind = (
  config: Pick<AiReviewConfig, "provider" | "baseURL">,
): AiReviewTransportKind => {
  if (config.provider === "ollama-cloud") {
    return "ollama-native";
  }

  if (config.provider === "ollama-local") {
    try {
      const parsedBaseURL = new URL(config.baseURL);
      return trimTrailingSlash(parsedBaseURL.pathname) === "/v1"
        ? "openai-compatible"
        : "ollama-native";
    } catch {
      return "ollama-native";
    }
  }

  return "openai-compatible";
};

const parseAiReviewProvider = (
  rawProvider: string | undefined,
  baseURLHint?: string,
): AiReviewProvider | undefined => {
  const normalizedProvider = trimOptionalString(rawProvider)?.toLowerCase();

  switch (normalizedProvider) {
    case undefined:
      return undefined;
    case "ollama-local":
      return "ollama-local";
    case "ollama-cloud":
      return "ollama-cloud";
    case "ollama":
      return baseURLHint !== undefined &&
        resolveAiReviewProvider(normalizeAiReviewBaseURL(baseURLHint)) ===
          "ollama-cloud"
        ? "ollama-cloud"
        : "ollama-local";
    case "openai":
      return "openai";
    case "openrouter":
      return "openrouter";
    case "openai-compatible":
    case "compatible":
    case "compat":
      return "openai-compatible";
    default:
      return undefined;
  }
};

const hasAnyConfiguredEnv = (
  env: NodeJS.ProcessEnv,
  names: string[],
): boolean => {
  return names.some((name) => trimOptionalString(env[name]) !== undefined);
};

const readFirstEnvString = (
  env: NodeJS.ProcessEnv,
  names: string[],
): string | undefined => {
  for (const name of names) {
    const value = trimOptionalString(env[name]);
    if (value !== undefined) {
      return value;
    }
  }

  return undefined;
};

const detectAiReviewProvider = (env: NodeJS.ProcessEnv): AiReviewProvider => {
  const explicitBaseURL = readFirstEnvString(env, ["AI_REVIEW_BASE_URL"]);
  const aliasBaseURL = readFirstEnvString(env, [
    "AI_REVIEW_BASE_URL",
    "OLLAMA_BASE_URL",
    "OPENAI_BASE_URL",
    "OPENROUTER_BASE_URL",
    "OPENAI_COMPATIBLE_BASE_URL",
  ]);
  const explicitProvider = parseAiReviewProvider(
    env.AI_REVIEW_PROVIDER,
    aliasBaseURL,
  );

  if (explicitProvider !== undefined) {
    return explicitProvider;
  }

  if (explicitBaseURL !== undefined) {
    return resolveAiReviewProvider(normalizeAiReviewBaseURL(explicitBaseURL));
  }

  if (
    hasAnyConfiguredEnv(env, [
      ...PROVIDER_ENV_KEYS.openrouter.baseURL,
      ...PROVIDER_ENV_KEYS.openrouter.model,
      ...PROVIDER_ENV_KEYS.openrouter.apiKey,
    ])
  ) {
    return "openrouter";
  }

  if (
    hasAnyConfiguredEnv(env, [
      ...PROVIDER_ENV_KEYS.openai.baseURL,
      ...PROVIDER_ENV_KEYS.openai.model,
      ...PROVIDER_ENV_KEYS.openai.apiKey,
    ])
  ) {
    return "openai";
  }

  if (
    hasAnyConfiguredEnv(env, [
      ...PROVIDER_ENV_KEYS["openai-compatible"].baseURL,
      ...PROVIDER_ENV_KEYS["openai-compatible"].model,
      ...PROVIDER_ENV_KEYS["openai-compatible"].apiKey,
    ])
  ) {
    return "openai-compatible";
  }

  if (
    hasAnyConfiguredEnv(env, [
      ...PROVIDER_ENV_KEYS["ollama-local"].baseURL,
      ...PROVIDER_ENV_KEYS["ollama-local"].model,
      ...PROVIDER_ENV_KEYS["ollama-local"].apiKey,
    ])
  ) {
    const ollamaBaseURL = readFirstEnvString(env, ["OLLAMA_BASE_URL"]);
    return ollamaBaseURL !== undefined &&
      resolveAiReviewProvider(normalizeAiReviewBaseURL(ollamaBaseURL)) ===
        "ollama-cloud"
      ? "ollama-cloud"
      : "ollama-local";
  }

  return DEFAULT_AI_REVIEW_PROVIDER;
};

const normalizeAiReviewConfig = (config: AiReviewConfig): AiReviewConfig => {
  try {
    return {
      ...config,
      baseURL: normalizeAiReviewBaseURL(config.baseURL, config.provider),
    };
  } catch {
    return config;
  }
};

const readEnvNumber = (
  env: NodeJS.ProcessEnv,
  name: string,
  fallbackValue: number,
): number => {
  const rawValue = env[name];

  if (rawValue === undefined) {
    return fallbackValue;
  }

  const parsedValue = Number(rawValue);

  return Number.isFinite(parsedValue) ? parsedValue : fallbackValue;
};

const readEnvEnabled = (env: NodeJS.ProcessEnv, name: string): boolean => {
  return env[name] !== "false";
};

export const resolveAiReviewConfig = (
  env: NodeJS.ProcessEnv = process.env,
): AiReviewConfig => {
  const provider = detectAiReviewProvider(env);
  const providerEnvKeys = PROVIDER_ENV_KEYS[provider];

  return normalizeAiReviewConfig({
    provider,
    baseURL:
      readFirstEnvString(env, [
        "AI_REVIEW_BASE_URL",
        ...providerEnvKeys.baseURL,
      ]) ?? PROVIDER_DEFAULT_BASE_URLS[provider],
    model:
      readFirstEnvString(env, ["AI_REVIEW_MODEL", ...providerEnvKeys.model]) ??
      DEFAULT_AI_REVIEW_MODEL,
    timeoutMs: readEnvNumber(
      env,
      "AI_REVIEW_TIMEOUT_MS",
      DEFAULT_AI_REVIEW_TIMEOUT_MS,
    ),
    apiKey:
      readFirstEnvString(env, [
        "AI_REVIEW_API_KEY",
        ...providerEnvKeys.apiKey,
      ]) ?? PROVIDER_DEFAULT_API_KEYS[provider],
    enabled: readEnvEnabled(env, "AI_REVIEW_ENABLED"),
  });
};

export const getAiReviewConfig = (
  env: NodeJS.ProcessEnv = process.env,
): AiReviewConfig => {
  return normalizeAiReviewConfig({
    ...resolveAiReviewConfig(env),
    ...configOverride,
  });
};

export const setAiReviewConfigOverride = (
  override: AiReviewConfigOverride,
): void => {
  const provider =
    override.provider ??
    (override.baseURL === undefined
      ? undefined
      : resolveAiReviewProvider(normalizeAiReviewBaseURL(override.baseURL)));

  configOverride = {
    ...override,
    provider,
    baseURL:
      override.baseURL === undefined
        ? undefined
        : normalizeAiReviewBaseURL(override.baseURL, provider),
  };
};

export const clearAiReviewConfigOverride = (): void => {
  configOverride = undefined;
};
