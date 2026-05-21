import {
  buildBenchmarkAssistantUnavailableReply,
  inspectBenchmarkAssistantQuestion,
  sanitizeBenchmarkAssistantPreview,
  sanitizeBenchmarkAssistantResponse,
} from "@/ai/assistant/benchmark/policy";
import type {
  AiSessionGateway,
  AiSessionRequest,
  AiSessionStreamEvent,
} from "@/ai/session/types";

export const BENCHMARK_ASSISTANT_CAPABILITIES = {
  citations: true,
  sourceQuotes: true,
  reasoningSignals: true,
  streaming: true,
} as const;

export const createBenchmarkAssistant = (gateway: AiSessionGateway) => {
  return {
    async run(
      request: AiSessionRequest,
      onEvent: (event: AiSessionStreamEvent) => void,
    ): Promise<string> {
      const blockedReason = inspectBenchmarkAssistantQuestion(
        request.userTurn.normalizedInput,
      );

      if (blockedReason !== undefined) {
        return blockedReason;
      }

      if (!gateway.enabled) {
        return buildBenchmarkAssistantUnavailableReply(
          "The current AI provider is disabled.",
        );
      }

      let rawAnswer = "";
      let emittedAnswer = "";
      const answer = await gateway.stream(request, (event) => {
        if (event.type !== "answer-delta") {
          onEvent(event);
          return;
        }

        rawAnswer += event.text;
        const preview = sanitizeBenchmarkAssistantPreview({
          answer: rawAnswer,
          sections: request.contextPacket.sections,
        });
        const delta = preview.slice(emittedAnswer.length);

        emittedAnswer = preview;

        if (delta.length > 0) {
          onEvent({
            type: "answer-delta",
            text: delta,
          });
        }
      });

      return sanitizeBenchmarkAssistantResponse({
        answer,
        sections: request.contextPacket.sections,
      });
    },
  };
};
