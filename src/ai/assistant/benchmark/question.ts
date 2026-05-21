export type BenchmarkAssistantQuestion = {
  rawInput: string;
  normalizedInput: string;
};

import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_CONTROL_PATTERN,
  ASSISTANT_MAX_QUESTION_CHARS,
  ASSISTANT_MAX_QUESTION_LINES,
} from "@/ai/assistant/constants/shared";

const normalizeLineBreaks = (value: string): string => {
  return value.replace(/\r\n?/g, "\n");
};

export const normalizeBenchmarkAssistantPreview = (value: string): string => {
  return normalizeLineBreaks(value)
    .replace(ASSISTANT_ANSI_PATTERN, "")
    .replace(ASSISTANT_CONTROL_PATTERN, "")
    .trim();
};

export const parseBenchmarkAssistantQuestion = (
  rawInput: string,
): BenchmarkAssistantQuestion => {
  const normalizedInput = normalizeBenchmarkAssistantPreview(rawInput);
  const lineCount = normalizedInput.split("\n").filter(Boolean).length;

  if (normalizedInput.length === 0) {
    throw new Error(
      "Ask about the current benchmark or press Enter on an empty prompt to continue.",
    );
  }

  if (normalizedInput.length > ASSISTANT_MAX_QUESTION_CHARS) {
    throw new Error(
      `Keep the question under ${ASSISTANT_MAX_QUESTION_CHARS} characters so the assistant stays focused on the current benchmark.`,
    );
  }

  if (lineCount > ASSISTANT_MAX_QUESTION_LINES) {
    throw new Error(
      `Keep the question within ${ASSISTANT_MAX_QUESTION_LINES} lines so the assistant stays focused on the current benchmark.`,
    );
  }

  return {
    rawInput,
    normalizedInput,
  };
};
