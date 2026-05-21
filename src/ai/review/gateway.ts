import { OllamaNativeReviewTransport } from "@/ai/transport/ollama";
import { OpenAiCompatibleReviewTransport } from "@/ai/transport/openai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import {
  getAiReviewConfig,
  resolveAiReviewTransportKind,
} from "@/ai/review/config";
import type {
  AiReviewConfig,
  AiReviewGateway,
  AiReviewRequest,
  AiReviewResponseValidator,
  AiReviewTransport,
} from "@/ai/types";

const MAX_AI_REVIEW_PROMPT_CHARS = 40000;

type AiReviewIssue = {
  signature: string;
  detail: string;
};

let lastAiReviewIssue: AiReviewIssue | undefined;
let cachedGatewaySignature: string | undefined;
let cachedGateway: AiReviewGateway | undefined;

const buildGatewaySignature = (config: AiReviewConfig): string => {
  return [
    config.provider,
    config.baseURL,
    config.model,
    String(config.timeoutMs),
    config.apiKey,
    String(config.enabled),
  ].join("|");
};

const sanitizeModelOutput = (value: string): string => {
  return value
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/```json|```/g, "")
    .trim();
};

const normalizeSmartQuotes = (value: string): string => {
  return value.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
};

const normalizeJsonLikeOutput = (value: string): string => {
  return value.replace(
    /("confidence"\s*:\s*)(low|medium|high)(\s*[},])/gi,
    (_, prefix: string, confidence: string, suffix: string) => {
      return `${prefix}"${confidence.toLowerCase()}"${suffix}`;
    },
  );
};

const escapeJsonStringControls = (value: string): string => {
  let escaped = false;
  let inString = false;
  let out = "";

  for (const character of value) {
    if (inString) {
      if (escaped) {
        out += character;
        escaped = false;
        continue;
      }

      if (character === "\\") {
        out += character;
        escaped = true;
        continue;
      }

      if (character === '"') {
        out += character;
        inString = false;
        continue;
      }

      if (character === "\n") {
        out += "\\n";
        continue;
      }

      if (character === "\r") {
        out += "\\r";
        continue;
      }

      if (character === "\t") {
        out += "\\t";
        continue;
      }

      out += character;
      continue;
    }

    if (character === '"') {
      inString = true;
    }

    out += character;
  }

  return out;
};

const repairJsonLikeOutput = (value: string): string => {
  return escapeJsonStringControls(
    normalizeJsonLikeOutput(normalizeSmartQuotes(value)),
  ).replace(/,\s*([}\]])/g, "$1");
};

const extractJsonObject = (value: string): string => {
  const trimmedValue = sanitizeModelOutput(value);

  let escaped = false;
  let inString = false;
  let depth = 0;
  let startIndex = -1;

  for (let index = 0; index < trimmedValue.length; index += 1) {
    const character = trimmedValue[index] ?? "";

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }

      if (character === "\\") {
        escaped = true;
        continue;
      }

      if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === "{") {
      if (depth === 0) {
        startIndex = index;
      }
      depth += 1;
      continue;
    }

    if (character === "}" && depth > 0) {
      depth -= 1;
      if (depth === 0 && startIndex >= 0) {
        return repairJsonLikeOutput(trimmedValue.slice(startIndex, index + 1));
      }
    }
  }

  throw new Error("The AI review model did not return a JSON object.");
};

const parseStructuredResponse = (value: string): unknown => {
  return JSON.parse(extractJsonObject(value));
};

const assertPromptSize = (request: AiReviewRequest): void => {
  const totalChars = request.systemPrompt.length + request.userPrompt.length;

  if (totalChars > MAX_AI_REVIEW_PROMPT_CHARS) {
    throw new Error(
      `AI review prompt exceeds max size of ${MAX_AI_REVIEW_PROMPT_CHARS} characters.`,
    );
  }
};

const setAiReviewIssue = (config: AiReviewConfig, detail: string): void => {
  lastAiReviewIssue = {
    signature: buildGatewaySignature(config),
    detail,
  };
};

export const clearAiReviewIssue = (config?: AiReviewConfig): void => {
  if (config === undefined) {
    lastAiReviewIssue = undefined;
    return;
  }

  if (lastAiReviewIssue?.signature === buildGatewaySignature(config)) {
    lastAiReviewIssue = undefined;
  }
};

export const getAiReviewIssue = (
  config: AiReviewConfig,
): string | undefined => {
  return lastAiReviewIssue?.signature === buildGatewaySignature(config)
    ? lastAiReviewIssue.detail
    : undefined;
};

export const createAiReviewTransport = (
  config: AiReviewConfig,
): AiReviewTransport => {
  return resolveAiReviewTransportKind(config) === "ollama-native"
    ? new OllamaNativeReviewTransport(config)
    : new OpenAiCompatibleReviewTransport(config);
};

export const createAiReviewGateway = (
  config: AiReviewConfig,
  transport: AiReviewTransport = createAiReviewTransport(config),
): AiReviewGateway => {
  const performReview = async (request: AiReviewRequest): Promise<string> => {
    try {
      if (!config.enabled) {
        throw new Error("AI review is disabled by configuration.");
      }

      assertPromptSize(request);

      const result = await transport.review(request);
      clearAiReviewIssue(config);
      return result;
    } catch (error) {
      setAiReviewIssue(
        config,
        formatAiReviewFallbackReason(error, config.model),
      );
      throw error;
    }
  };

  return {
    enabled: config.enabled,
    model: config.model,
    review(request) {
      return performReview(request);
    },
    async reviewStructured<T>(
      request: AiReviewRequest,
      validate: AiReviewResponseValidator<T>,
    ): Promise<T> {
      const rawResponse = await performReview(request);
      return validate(parseStructuredResponse(rawResponse));
    },
  };
};

export const getAiReviewGateway = (): AiReviewGateway => {
  const config = getAiReviewConfig();
  const signature = buildGatewaySignature(config);

  if (cachedGateway !== undefined && cachedGatewaySignature === signature) {
    return cachedGateway;
  }

  cachedGateway = createAiReviewGateway(config);
  cachedGatewaySignature = signature;

  return cachedGateway;
};

export const isAiReviewEnabled = (): boolean => {
  return getAiReviewGateway().enabled;
};

export const getAiReviewModel = (): string => {
  return getAiReviewGateway().model;
};
