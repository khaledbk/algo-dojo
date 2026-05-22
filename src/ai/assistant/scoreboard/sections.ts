import type { DashboardSideMetrics } from "@/app/dashboard/types";
import type {
  ScoreboardDetailEntry,
  ScoreboardSessionRecord,
} from "@/app/services/scoreboard/types";
import {
  SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS,
  SCOREBOARD_ASSISTANT_MAX_TOTAL_CHARS,
} from "@/ai/assistant/constants/scoreboard";
import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_HEADING_PATTERN,
} from "@/ai/assistant/constants/shared";
import type {
  ScoreboardDetailQuestionPreview,
  SectionBucket,
} from "@/ai/assistant/scoreboard/types";

export { SCOREBOARD_ASSISTANT_MAX_TOTAL_CHARS };

export const toSectionId = (value: string): string => {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized.length > 0 ? normalized : "overview";
};

export const sanitizeLine = (value: string): string => {
  return value.replace(ASSISTANT_ANSI_PATTERN, "").replace(/\r/g, "");
};

export const trimSectionText = (value: string): string => {
  if (value.length <= SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS) {
    return value;
  }

  return `${value.slice(0, SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS - 1).trimEnd()}…`;
};

export const pushSection = (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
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

  let sectionId = toSectionId(options.id);
  let suffix = 2;
  while (options.usedIds.has(sectionId)) {
    sectionId = `${toSectionId(options.id)}-${suffix}`;
    suffix += 1;
  }

  options.usedIds.add(sectionId);
  options.sections.push({
    id: sectionId,
    title: options.title,
    text,
    citable: true,
    quoteable: true,
  });
};

export const pushLessonSections = (options: {
  lessonLines: string[];
  sections: SectionBucket[];
  usedIds: Set<string>;
}): void => {
  let currentTitle = "Overview";
  let currentId = "overview";
  let currentLines: string[] = [];

  const flush = (): void => {
    pushSection({
      sections: options.sections,
      usedIds: options.usedIds,
      id: currentId,
      title: currentTitle,
      lines: currentLines,
    });
  };

  for (const line of options.lessonLines) {
    const normalizedLine = sanitizeLine(line);
    const heading = normalizedLine.match(ASSISTANT_HEADING_PATTERN);

    if (heading !== null) {
      flush();
      currentTitle = heading[1].trim();
      currentId = toSectionId(currentTitle);
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  flush();
};

export const pushSideMetricsSection = (options: {
  sideMetrics: DashboardSideMetrics | null;
  sections: SectionBucket[];
  usedIds: Set<string>;
}): void => {
  if (options.sideMetrics === null) {
    return;
  }

  const lines = [
    `Title: ${options.sideMetrics.title}`,
    ...(options.sideMetrics.stageLabel === undefined
      ? []
      : [`Stage: ${options.sideMetrics.stageLabel}`]),
    ...(options.sideMetrics.progressPercent === undefined
      ? []
      : [`Progress: ${options.sideMetrics.progressPercent}%`]),
    ...(options.sideMetrics.primaryMetricLabel === undefined ||
    options.sideMetrics.primaryMetricPercent === undefined
      ? []
      : [
          `${options.sideMetrics.primaryMetricLabel}: ${options.sideMetrics.primaryMetricPercent}%`,
        ]),
    "",
    ...options.sideMetrics.rows.map(([label, value]) => `${label}: ${value}`),
  ];

  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: "scoreboard-details",
    title: "Scoreboard details",
    lines,
  });
};

export const collectLatestEntries = (
  session: ScoreboardSessionRecord | undefined,
): Map<string, ScoreboardDetailEntry> => {
  const entries = new Map<string, ScoreboardDetailEntry>();

  for (const section of session?.detailSections ?? []) {
    for (const entry of section.entries) {
      entries.set(entry.id, entry);
    }
  }

  return entries;
};

export const buildLatestResultLine = (
  entry: ScoreboardDetailEntry | undefined,
): string | undefined => {
  if (entry === undefined) {
    return undefined;
  }

  return [
    `Latest saved result: ${entry.status.replaceAll("-", " ")}`,
    `Score: ${entry.earnedScore}/${entry.possibleScore}`,
    entry.note === undefined ? undefined : `Note: ${entry.note}`,
  ]
    .filter((line): line is string => line !== undefined)
    .join(" · ");
};

export const resolveQuestionStatusTone = (
  entry: ScoreboardDetailEntry | undefined,
): ScoreboardDetailQuestionPreview["statusTone"] => {
  switch (entry?.status) {
    case "correct":
    case "accepted":
    case "completed":
    case "covered":
    case "passed":
      return "green";
    case "missed":
    case "blocked":
    case "missing":
    case "failed":
    case "stopped":
      return "red";
    default:
      return undefined;
  }
};

export const resolvePassedTone = (
  passed: boolean | null | undefined,
): ScoreboardDetailQuestionPreview["statusTone"] => {
  if (passed === true) {
    return "green";
  }

  if (passed === false) {
    return "red";
  }

  return undefined;
};
