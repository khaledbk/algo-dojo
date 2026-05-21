import {
  buildScoreboardAssistantUnavailableReply,
  inspectScoreboardAssistantQuestion,
  sanitizeScoreboardAssistantPreview,
  sanitizeScoreboardAssistantResponse,
} from "@/ai/assistant/scoreboard/policy";
import type {
  AiSessionGateway,
  AiSessionRequest,
  AiSessionStreamEvent,
} from "@/ai/session/types";

export const SCOREBOARD_ASSISTANT_CAPABILITIES = {
  citations: true,
  sourceQuotes: true,
  reasoningSignals: true,
  streaming: true,
} as const;

export const createScoreboardAssistant = (gateway: AiSessionGateway) => {
  return {
    async run(
      request: AiSessionRequest,
      onEvent: (event: AiSessionStreamEvent) => void,
    ): Promise<string> {
      const blockedReason = inspectScoreboardAssistantQuestion(
        request.userTurn.normalizedInput,
      );

      if (blockedReason !== undefined) {
        return blockedReason;
      }

      if (!gateway.enabled) {
        return buildScoreboardAssistantUnavailableReply(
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
        const preview = sanitizeScoreboardAssistantPreview({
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

      return sanitizeScoreboardAssistantResponse({
        answer,
        sections: request.contextPacket.sections,
      });
    },
  };
};
