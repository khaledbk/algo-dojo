import type { AiSessionContextPacket } from "@/ai/session/types";
import {
  RUN_ASSISTANT_MAX_SECTION_CHARS,
  RUN_ASSISTANT_MAX_TOTAL_CHARS,
} from "@/ai/assistant/constants/run";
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
  if (value.length <= RUN_ASSISTANT_MAX_SECTION_CHARS) {
    return value;
  }

  return `${value.slice(0, RUN_ASSISTANT_MAX_SECTION_CHARS - 1).trimEnd()}…`;
};

const pushSection = (options: {
  sections: AiSessionContextPacket["sections"];
  id: string;
  title: string;
  lines: string[];
}): void => {
  const text = trimSectionText(
    options.lines
      .map((line) => sanitizeLine(line))
      .join("\n")
      .trim(),
  );

  if (text.length === 0) {
    return;
  }

  options.sections.push({
    id: options.id,
    title: options.title,
    text,
    citable: true,
    quoteable: true,
  });
};

export const buildRunAssistantContextPacket = (options: {
  lessonLines: string[];
  detailLines: string[];
  runSnapshotLines: string[];
  sessionKey: string;
  title: string;
}): AiSessionContextPacket => {
  const sections: AiSessionContextPacket["sections"] = [];
  let currentTitle = "Overview";
  let currentId = "overview";
  let currentLines: string[] = [];

  const flushLessonSection = (): void => {
    pushSection({
      sections,
      id: currentId,
      title: currentTitle,
      lines: currentLines,
    });
  };

  for (const line of options.lessonLines) {
    const normalizedLine = sanitizeLine(line);
    const heading = normalizedLine.match(ASSISTANT_HEADING_PATTERN);

    if (heading !== null) {
      flushLessonSection();
      currentTitle = heading[1].trim();
      currentId = toSectionId(currentTitle);
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  flushLessonSection();
  pushSection({
    sections,
    id: "details",
    title: "Details",
    lines: options.detailLines,
  });
  pushSection({
    sections,
    id: "run-example",
    title: "Run example",
    lines: options.runSnapshotLines,
  });

  let totalChars = 0;
  const boundedSections = sections.filter((section) => {
    totalChars += section.text.length;
    return totalChars <= RUN_ASSISTANT_MAX_TOTAL_CHARS;
  });

  return {
    sessionKey: options.sessionKey,
    title: options.title,
    sections:
      boundedSections.length > 0 ? boundedSections : sections.slice(0, 1),
  };
};
