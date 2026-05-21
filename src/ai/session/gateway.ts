import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import { resolveAiReviewTransportKind } from "@/ai/review/config";
import { OpenAiCompatibleSessionTransport } from "@/ai/transport/openai";
import { OllamaNativeSessionTransport } from "@/ai/transport/ollama";
import type { AiReviewConfig } from "@/ai/types";
import type {
  AiSessionGateway,
  AiSessionRequest,
  AiSessionTransport,
} from "@/ai/session/types";

const MAX_AI_SESSION_PROMPT_CHARS = 40000;

const assertPromptSize = (request: AiSessionRequest): void => {
  const totalChars =
    request.prompt.systemPrompt.length + request.prompt.userPrompt.length;

  if (totalChars > MAX_AI_SESSION_PROMPT_CHARS) {
    throw new Error(
      `AI session prompt exceeds max size of ${MAX_AI_SESSION_PROMPT_CHARS} characters.`,
    );
  }
};

export const createAiSessionTransport = (
  config: AiReviewConfig,
): AiSessionTransport => {
  return resolveAiReviewTransportKind(config) === "ollama-native"
    ? new OllamaNativeSessionTransport(config)
    : new OpenAiCompatibleSessionTransport(config);
};

export const createAiSessionGateway = (
  config: AiReviewConfig,
  transport: AiSessionTransport = createAiSessionTransport(config),
): AiSessionGateway => {
  const runGenerate = async (request: AiSessionRequest): Promise<string> => {
    if (!config.enabled) {
      throw new Error("AI session is disabled by configuration.");
    }

    assertPromptSize(request);
    return transport.generate(request.prompt);
  };

  return {
    enabled: config.enabled,
    model: config.model,
    generate(request) {
      return runGenerate(request);
    },
    async stream(request, onEvent) {
      if (!config.enabled) {
        const error = new Error("AI session is disabled by configuration.");
        onEvent({
          type: "error",
          message: formatAiReviewFallbackReason(error, config.model),
          retryable: false,
        });
        throw error;
      }

      assertPromptSize(request);

      try {
        if (!request.capabilities.streaming) {
          const buffered = await transport.generate(request.prompt);
          if (buffered.length > 0) {
            onEvent({ type: "answer-delta", text: buffered });
          }
          onEvent({ type: "done", finishReason: "stop" });
          return buffered;
        }

        return await transport.stream(request.prompt, onEvent);
      } catch (error) {
        onEvent({
          type: "error",
          message: formatAiReviewFallbackReason(error, config.model),
          retryable: true,
        });
        throw error;
      }
    },
  };
};
