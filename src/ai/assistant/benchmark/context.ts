import type { AiSessionContextPacket } from "@/ai/session/types";
import {
  BENCHMARK_ASSISTANT_MAX_SECTION_CHARS,
  BENCHMARK_ASSISTANT_MAX_TOTAL_CHARS,
} from "@/ai/assistant/constants/benchmark";
import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_HEADING_PATTERN,
} from "@/ai/assistant/constants/shared";

const toSectionId = (value: string): string => {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized.length > 0 ? normalized : "overview";
};

const sanitizeLine = (value: string): string => {
  return value.replace(ASSISTANT_ANSI_PATTERN, "").replace(/\r/g, "");
};

const trimSectionText = (value: string): string => {
  if (value.length <= BENCHMARK_ASSISTANT_MAX_SECTION_CHARS) {
    return value;
  }

  return `${value.slice(0, BENCHMARK_ASSISTANT_MAX_SECTION_CHARS - 1).trimEnd()}…`;
};

export const buildBenchmarkAssistantContextPacket = (options: {
  lessonLines: string[];
  sessionKey: string;
  title: string;
}): AiSessionContextPacket => {
  const sections: AiSessionContextPacket["sections"] = [];
  let currentTitle = "Overview";
  let currentId = "overview";
  let currentLines: string[] = [];

  const flushSection = (): void => {
    const text = trimSectionText(
      currentLines
        .map((line) => sanitizeLine(line))
        .join("\n")
        .trim(),
    );

    if (text.length === 0) {
      return;
    }

    sections.push({
      id: currentId,
      title: currentTitle,
      text,
      citable: true,
      quoteable: true,
    });
  };

  for (const line of options.lessonLines) {
    const heading = line.match(ASSISTANT_HEADING_PATTERN);

    if (heading !== null) {
      flushSection();
      currentTitle = heading[1].trim();
      currentId = toSectionId(currentTitle);
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  flushSection();

  let totalChars = 0;
  const boundedSections = sections.filter((section) => {
    totalChars += section.text.length;
    return totalChars <= BENCHMARK_ASSISTANT_MAX_TOTAL_CHARS;
  });

  return {
    sessionKey: options.sessionKey,
    title: options.title,
    sections:
      boundedSections.length > 0 ? boundedSections : sections.slice(0, 1),
  };
};
