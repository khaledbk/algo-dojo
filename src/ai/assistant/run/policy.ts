import type { AiSessionContextSection } from "@/ai/session/types";
import { RUN_ASSISTANT_BLOCKED_PATTERNS } from "@/ai/assistant/constants/run";
import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_CONTROL_PATTERN,
  ASSISTANT_FENCE_PATTERN,
  ASSISTANT_OPEN_SOURCE_TAIL_PATTERN,
  ASSISTANT_OPEN_THINK_TAIL_PATTERN,
  ASSISTANT_SOURCE_PATTERN,
  ASSISTANT_THINK_PATTERN,
} from "@/ai/assistant/constants/shared";

export const inspectRunAssistantQuestion = (
  normalizedInput: string,
): string | undefined => {
  for (const pattern of RUN_ASSISTANT_BLOCKED_PATTERNS) {
    if (pattern.test(normalizedInput)) {
      return "I can only answer from the current run screen. Ask about the visible source, details, or run example snapshot.";
    }
  }

  return undefined;
};

export const buildRunAssistantUnavailableReply = (detail: string): string => {
  return `AI assistant unavailable for this run screen right now. ${detail}`;
};

const sanitizeRunAssistantText = (options: {
  answer: string;
  sections: AiSessionContextSection[];
  partial: boolean;
}): string => {
  const allowedSectionIds = new Set(
    options.sections.map((section) => section.id),
  );

  let sanitized = options.answer
    .replace(ASSISTANT_THINK_PATTERN, "")
    .replace(ASSISTANT_FENCE_PATTERN, "")
    .replace(ASSISTANT_ANSI_PATTERN, "")
    .replace(ASSISTANT_CONTROL_PATTERN, "");

  if (options.partial) {
    sanitized = sanitized
      .replace(ASSISTANT_OPEN_THINK_TAIL_PATTERN, "")
      .replace(ASSISTANT_OPEN_SOURCE_TAIL_PATTERN, "");
  }

  return sanitized
    .replace(ASSISTANT_SOURCE_PATTERN, (_, sectionId: string) => {
      return allowedSectionIds.has(sectionId) ? `[source:${sectionId}]` : "";
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

export const sanitizeRunAssistantPreview = (options: {
  answer: string;
  sections: AiSessionContextSection[];
}): string => {
  return sanitizeRunAssistantText({
    answer: options.answer,
    sections: options.sections,
    partial: true,
  });
};

export const sanitizeRunAssistantResponse = (options: {
  answer: string;
  sections: AiSessionContextSection[];
}): string => {
  const sanitized = sanitizeRunAssistantText({
    answer: options.answer,
    sections: options.sections,
    partial: false,
  });

  if (sanitized.length > 0) {
    return sanitized;
  }

  return "The current AI model did not return a usable final answer for this run screen. Your question may still be valid. Try asking it again more directly about the visible source, details, or run example snapshot.";
};
