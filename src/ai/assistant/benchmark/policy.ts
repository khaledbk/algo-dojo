import type { AiSessionContextSection } from "@/ai/session/types";
import { BENCHMARK_ASSISTANT_BLOCKED_PATTERNS } from "@/ai/assistant/constants/benchmark";
import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_CONTROL_PATTERN,
  ASSISTANT_FENCE_PATTERN,
  ASSISTANT_OPEN_SOURCE_TAIL_PATTERN,
  ASSISTANT_OPEN_THINK_TAIL_PATTERN,
  ASSISTANT_SOURCE_PATTERN,
  ASSISTANT_THINK_PATTERN,
} from "@/ai/assistant/constants/shared";

export const inspectBenchmarkAssistantQuestion = (
  normalizedInput: string,
): string | undefined => {
  for (const pattern of BENCHMARK_ASSISTANT_BLOCKED_PATTERNS) {
    if (pattern.test(normalizedInput)) {
      return "I can only answer from the current benchmark screen. Ask about the visible notes, complexity summary, code, chart, bars, or timing table.";
    }
  }

  return undefined;
};

export const buildBenchmarkAssistantUnavailableReply = (
  detail: string,
): string => {
  return `AI assistant unavailable for this benchmark right now. ${detail}`;
};

const sanitizeBenchmarkAssistantText = (options: {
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

export const sanitizeBenchmarkAssistantPreview = (options: {
  answer: string;
  sections: AiSessionContextSection[];
}): string => {
  return sanitizeBenchmarkAssistantText({
    answer: options.answer,
    sections: options.sections,
    partial: true,
  });
};

export const sanitizeBenchmarkAssistantResponse = (options: {
  answer: string;
  sections: AiSessionContextSection[];
}): string => {
  const sanitized = sanitizeBenchmarkAssistantText({
    answer: options.answer,
    sections: options.sections,
    partial: false,
  });

  if (sanitized.length > 0) {
    return sanitized;
  }

  return "The current AI model did not return a usable final answer for this benchmark screen. Your question may still be valid. Try asking it again more directly about the visible code, notes, or measurements.";
};
