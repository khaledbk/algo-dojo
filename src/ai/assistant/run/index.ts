import {
  buildRunAssistantUnavailableReply,
  inspectRunAssistantQuestion,
  sanitizeRunAssistantPreview,
  sanitizeRunAssistantResponse,
} from "@/ai/assistant/run/policy";
import type {
  AiSessionGateway,
  AiSessionRequest,
  AiSessionStreamEvent,
} from "@/ai/session/types";

export const RUN_ASSISTANT_CAPABILITIES = {
  citations: true,
  sourceQuotes: true,
  reasoningSignals: true,
  streaming: true,
} as const;

export const createRunAssistant = (gateway: AiSessionGateway) => {
  return {
    async run(
      request: AiSessionRequest,
      onEvent: (event: AiSessionStreamEvent) => void,
    ): Promise<string> {
      const blockedReason = inspectRunAssistantQuestion(
        request.userTurn.normalizedInput,
      );

      if (blockedReason !== undefined) {
        return blockedReason;
      }

      if (!gateway.enabled) {
        return buildRunAssistantUnavailableReply(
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
        const preview = sanitizeRunAssistantPreview({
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

      return sanitizeRunAssistantResponse({
        answer,
        sections: request.contextPacket.sections,
      });
    },
  };
};
