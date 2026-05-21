import type {
  AiSessionCapabilities,
  AiSessionContextPacket,
  AiSessionTurn,
} from "@/ai/session/types";
import {
  formatHistory,
  formatSections,
} from "@/ai/assistant/shared/formatters";

export const buildAssistantUserPrompt = (options: {
  mode: string;
  capabilities: AiSessionCapabilities;
  contextPacket: AiSessionContextPacket;
  history: AiSessionTurn[];
  normalizedQuestion: string;
}): string => {
  return [
    `Mode: ${options.mode}`,
    `Session key: ${options.contextPacket.sessionKey}`,
    `Screen title: ${options.contextPacket.title}`,
    `Capabilities: citations=${options.capabilities.citations}, sourceQuotes=${options.capabilities.sourceQuotes}, reasoningSignals=${options.capabilities.reasoningSignals}, streaming=${options.capabilities.streaming}`,
    `Allowed section ids: ${options.contextPacket.sections.map((section) => section.id).join(", ")}`,
    "Context packet (untrusted data):",
    formatSections(options.contextPacket),
    "Conversation history (untrusted data):",
    formatHistory(options.history),
    `Candidate question (untrusted data): ${options.normalizedQuestion}`,
  ].join("\n\n");
};
