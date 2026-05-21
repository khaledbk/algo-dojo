import type { DashboardSideMetrics } from "@/app/dashboard/types";
import type { ScoreboardDetailQuestionPreview } from "@/ai/assistant/scoreboard/context";
import { padAnsi, wrapAnsiLine } from "@/app/ink/text";
import {
  SCOREBOARD_MODE,
  SCOREBOARD_MODE_LABEL,
  type ScoreboardCatalog,
  type ScoreboardDetailEntry,
  type ScoreboardDetailSection,
  type ScoreboardItemSummary,
  type ScoreboardMode,
  type ScoreboardModeSummary,
  type ScoreboardSessionRecord,
  type ScoreboardState,
  type ScoreboardSummary,
  type ScoreboardTopicSummary,
} from "@/app/services/scoreboard/types";
import { theme } from "@/utils/terminalTheme";

const formatDateTime = (value: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return value;
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const pluralize = (count: number, singular: string): string => {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
};

const isCompletedItem = (sessions: ScoreboardSessionRecord[]): boolean => {
  return sessions.some((session) => session.completed);
};

const buildTopicSummaries = (
  items: ScoreboardCatalog["modes"][ScoreboardMode]["items"],
  completedItemIds: Set<string>,
): ScoreboardTopicSummary[] => {
  const buckets = new Map<
    string,
    { totalItems: number; completedItems: number }
  >();

  for (const item of items) {
    const bucket = buckets.get(item.topicLabel) ?? {
      totalItems: 0,
      completedItems: 0,
    };
    bucket.totalItems += 1;
    bucket.completedItems += completedItemIds.has(item.itemId) ? 1 : 0;
    buckets.set(item.topicLabel, bucket);
  }

  return Array.from(buckets.entries()).map(([topicLabel, bucket]) => {
    return {
      topicLabel,
      totalItems: bucket.totalItems,
      completedItems: bucket.completedItems,
      completionPercent:
        bucket.totalItems === 0
          ? 0
          : Math.round((bucket.completedItems / bucket.totalItems) * 100),
    };
  });
};

const buildModeSummary = (options: {
  mode: ScoreboardMode;
  catalog: ScoreboardCatalog;
  state: ScoreboardState;
}): ScoreboardModeSummary => {
  const catalogItems = options.catalog.modes[options.mode].items;
  const modeLedger = options.state.modes[options.mode];
  const completedItemIds = new Set<string>(
    catalogItems
      .filter((item) => {
        const entry = modeLedger.entries[item.itemId];
        return entry !== undefined && isCompletedItem(entry.sessions);
      })
      .map((item) => item.itemId),
  );
  const topicSummaries = buildTopicSummaries(catalogItems, completedItemIds);
  const topicSummaryMap = new Map(
    topicSummaries.map((summary) => [summary.topicLabel, summary]),
  );
  const completionPercent =
    catalogItems.length === 0
      ? 0
      : Math.round((completedItemIds.size / catalogItems.length) * 100);

  const items = catalogItems.map((item) => {
    const ledger = modeLedger.entries[item.itemId];
    const sessions = ledger?.sessions ?? [];
    const latestRun = sessions.at(-1);
    const latestCompletedRun = [...sessions]
      .reverse()
      .find((session) => session.completed);

    return {
      mode: item.mode,
      itemId: item.itemId,
      label: item.label,
      topicLabel: item.topicLabel,
      unitLabel: item.unitLabel,
      unitCount: item.unitCount,
      details: item.details,
      sessions,
      totalRuns: sessions.length,
      completedRuns: sessions.filter((session) => session.completed).length,
      partialRuns: sessions.filter((session) => !session.completed).length,
      allTimeHigh: ledger?.allTimeHigh ?? 0,
      lastTimeHigh: ledger?.lastTimeHigh ?? 0,
      latestRun,
      latestCompletedRun,
      modeCompletionPercent: completionPercent,
      topicCompletionPercent:
        topicSummaryMap.get(item.topicLabel)?.completionPercent ?? 0,
    };
  });

  return {
    mode: options.mode,
    label: SCOREBOARD_MODE_LABEL[options.mode],
    totalItems: catalogItems.length,
    completedItems: completedItemIds.size,
    completionPercent,
    allTimeHigh: modeLedger.allTimeHigh,
    lastTimeHigh: modeLedger.lastTimeHigh,
    items,
    topics: topicSummaries,
  };
};

export const buildScoreboardSummary = (options: {
  state: ScoreboardState;
  catalog: ScoreboardCatalog;
}): ScoreboardSummary => {
  return {
    modes: {
      quiz: buildModeSummary({
        mode: SCOREBOARD_MODE.quiz,
        catalog: options.catalog,
        state: options.state,
      }),
      assessment: buildModeSummary({
        mode: SCOREBOARD_MODE.assessment,
        catalog: options.catalog,
        state: options.state,
      }),
      challenge: buildModeSummary({
        mode: SCOREBOARD_MODE.challenge,
        catalog: options.catalog,
        state: options.state,
      }),
      exam: buildModeSummary({
        mode: SCOREBOARD_MODE.exam,
        catalog: options.catalog,
        state: options.state,
      }),
    },
  };
};

const formatOrigin = (session: ScoreboardSessionRecord): string => {
  if (session.origin.kind === "standalone") {
    return "standalone";
  }

  return `exam:${session.origin.label}`;
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

const SCOREBOARD_MAIN_PANE_RATIO = 0.6;
const SCOREBOARD_TABLE_FALLBACK_WIDTH = 56;

const normalizeStatusLabel = (status: string): string => {
  return status.replaceAll("-", " ");
};

const styleStatus = (status: string): string => {
  switch (status) {
    case "correct":
    case "accepted":
    case "completed":
    case "covered":
    case "passed":
      return theme.success(normalizeStatusLabel(status));
    case "retrying":
    case "partial":
      return theme.warning(normalizeStatusLabel(status));
    case "missed":
    case "blocked":
    case "missing":
    case "failed":
    case "stopped":
      return theme.error(normalizeStatusLabel(status));
    default:
      return theme.value(normalizeStatusLabel(status));
  }
};

const styleScore = (entry: ScoreboardDetailEntry): string => {
  const value = `${entry.earnedScore}/${entry.possibleScore}`;

  if (entry.possibleScore <= 0) {
    return theme.value(value);
  }

  if (entry.earnedScore >= entry.possibleScore) {
    return theme.success(value);
  }

  if (entry.earnedScore === 0) {
    return entry.completed ? theme.error(value) : theme.warning(value);
  }

  return theme.warning(value);
};

const formatEntryNote = (entry: ScoreboardDetailEntry): string | undefined => {
  const note = entry.note?.trim();

  if (note === undefined || note.length === 0) {
    return undefined;
  }

  const answeredAndCorrect = /^answered\s+(.+?)\s+·\s+correct\s+(.+)$/i.exec(
    note,
  );

  if (answeredAndCorrect !== null) {
    return `answer ${answeredAndCorrect[1]} -> ${answeredAndCorrect[2]}`;
  }

  const answeredOnly = /^answered\s+(.+)$/i.exec(note);

  if (answeredOnly !== null) {
    return `answer ${answeredOnly[1]}`;
  }

  return note;
};

const styleQuestionMarker = (
  tone: ScoreboardDetailQuestionPreview["statusTone"],
  index: number,
): string => {
  const marker = `Q${index + 1}:`;

  if (tone === "green") {
    return theme.success(marker);
  }

  if (tone === "red") {
    return theme.error(marker);
  }

  return theme.value(marker);
};

const buildQuestionDetailLines = (
  questions: ScoreboardDetailQuestionPreview[],
): string[] => {
  if (questions.length === 0) {
    return [];
  }

  return questions.map((question, index) => {
    return `${styleQuestionMarker(question.statusTone, index)} ${theme.value(question.text)}`;
  });
};

const resolveBreakdownTableWidth = (): number => {
  const screenWidth = process.stdout.columns;

  if (screenWidth === undefined || screenWidth <= 0) {
    return SCOREBOARD_TABLE_FALLBACK_WIDTH;
  }

  const mainPaneWidth = Math.max(
    24,
    Math.floor(screenWidth * SCOREBOARD_MAIN_PANE_RATIO),
  );

  return Math.max(32, mainPaneWidth - 2);
};

const buildBreakdownTable = (section: ScoreboardDetailSection): string[] => {
  const tableWidth = resolveBreakdownTableWidth();
  const itemNaturalWidth = clamp(
    Math.max(
      "Item".length,
      ...section.entries.map((entry) => entry.label.length),
    ),
    6,
    14,
  );
  const resultNaturalWidth = clamp(
    Math.max(
      "Result".length,
      ...section.entries.map(
        (entry) => normalizeStatusLabel(entry.status).length,
      ),
    ),
    7,
    10,
  );
  const scoreNaturalWidth = clamp(
    Math.max(
      "Score".length,
      ...section.entries.map(
        (entry) => `${entry.earnedScore}/${entry.possibleScore}`.length,
      ),
    ),
    5,
    7,
  );
  const minWidths = [6, 7, 5, 12];
  const widths = [...minWidths];
  const separatorWidth = 5;
  let remainingWidth = Math.max(
    0,
    tableWidth - separatorWidth - widths.reduce((sum, width) => sum + width, 0),
  );

  const fixedTargets = [
    itemNaturalWidth,
    resultNaturalWidth,
    scoreNaturalWidth,
  ];
  for (const [index, target] of fixedTargets.entries()) {
    const delta = Math.min(remainingWidth, Math.max(0, target - widths[index]));
    widths[index] += delta;
    remainingWidth -= delta;
  }

  widths[3] += remainingWidth;

  const [itemWidth, statusWidth, scoreWidth, detailWidth] = widths;
  const divider = theme.tableDivider(
    `├${"─".repeat(itemWidth)}┼${"─".repeat(statusWidth)}┼${"─".repeat(scoreWidth)}┼${"─".repeat(detailWidth)}┤`,
  );

  const lines = [
    theme.section(section.label),
    "",
    theme.tableDivider(
      `┌${"─".repeat(itemWidth)}┬${"─".repeat(statusWidth)}┬${"─".repeat(scoreWidth)}┬${"─".repeat(detailWidth)}┐`,
    ),
    `${theme.tableDivider("│")}${padAnsi(theme.tableHeader("Item"), itemWidth)}${theme.tableDivider("│")}${padAnsi(theme.tableHeader("Result"), statusWidth)}${theme.tableDivider("│")}${padAnsi(theme.tableHeader("Score"), scoreWidth)}${theme.tableDivider("│")}${padAnsi(theme.tableHeader("Detail"), detailWidth)}${theme.tableDivider("│")}`,
    divider,
  ];

  for (const [index, entry] of section.entries.entries()) {
    const wrappedItem = wrapAnsiLine(theme.value(entry.label), itemWidth, {
      hard: true,
    });
    const wrappedStatus = wrapAnsiLine(styleStatus(entry.status), statusWidth, {
      hard: true,
    });
    const wrappedScore = wrapAnsiLine(styleScore(entry), scoreWidth, {
      hard: true,
    });
    const wrappedDetail = wrapAnsiLine(
      formatEntryNote(entry) === undefined
        ? theme.subdued("—")
        : `${theme.label("detail:")} ${theme.subdued(formatEntryNote(entry) ?? "")}`,
      detailWidth,
      { hard: true },
    );
    const rowHeight = Math.max(
      1,
      wrappedItem.length,
      wrappedStatus.length,
      wrappedScore.length,
      wrappedDetail.length,
    );

    for (let lineIndex = 0; lineIndex < rowHeight; lineIndex += 1) {
      lines.push(
        `${theme.tableDivider("│")}${padAnsi(wrappedItem[lineIndex] ?? "", itemWidth)}${theme.tableDivider("│")}${padAnsi(wrappedStatus[lineIndex] ?? "", statusWidth)}${theme.tableDivider("│")}${padAnsi(wrappedScore[lineIndex] ?? "", scoreWidth)}${theme.tableDivider("│")}${padAnsi(wrappedDetail[lineIndex] ?? "", detailWidth)}${theme.tableDivider("│")}`,
      );
    }

    if (index < section.entries.length - 1) {
      lines.push(divider);
    }
  }

  lines.push(
    theme.tableDivider(
      `└${"─".repeat(itemWidth)}┴${"─".repeat(statusWidth)}┴${"─".repeat(scoreWidth)}┴${"─".repeat(detailWidth)}┘`,
    ),
  );

  return lines;
};

const buildRunHistoryLine = (session: ScoreboardSessionRecord): string => {
  return [
    formatDateTime(session.endedAt),
    session.completed ? "completed" : "partial",
    `score ${session.normalizedScore}%`,
    `${session.earnedScore}/${session.possibleScore}`,
    `completion ${session.completionPercent}%`,
    formatOrigin(session),
  ].join(" · ");
};

const buildSectionLines = (session: ScoreboardSessionRecord): string[] => {
  const lines: string[] = [];

  for (const section of session.detailSections) {
    if (section.entries.length === 0) {
      continue;
    }

    lines.push("", ...buildBreakdownTable(section));
  }

  return lines;
};

export const buildScoreboardModeMenuDescription = (
  summary: ScoreboardModeSummary,
): string => {
  return [
    `${summary.completedItems}/${summary.totalItems} completed`,
    `best ${summary.allTimeHigh}%`,
    `last ${summary.lastTimeHigh}%`,
  ].join(" · ");
};

export const buildScoreboardTopicDescription = (
  item: ScoreboardItemSummary,
): string => {
  const latestProgress = item.latestRun?.completionPercent ?? 0;
  const latestScore = item.latestRun?.normalizedScore ?? 0;
  const status =
    item.totalRuns === 0
      ? "no runs yet"
      : `${item.completedRuns} done / ${item.partialRuns} partial`;

  return [
    item.topicLabel,
    `best ${item.allTimeHigh}%`,
    `last ${item.lastTimeHigh}%`,
    `latest ${latestScore}%`,
    `progress ${latestProgress}%`,
    status,
  ].join(" · ");
};

export const buildScoreboardTopicProgressText = (
  item: ScoreboardItemSummary,
): string => {
  if (item.totalRuns === 0) {
    return `best ${item.allTimeHigh}% · completion ${item.topicCompletionPercent}% · no runs yet`;
  }

  return [
    `best ${item.allTimeHigh}%`,
    `last ${item.lastTimeHigh}%`,
    `completion ${item.topicCompletionPercent}%`,
    `${item.completedRuns} done / ${item.partialRuns} partial`,
  ].join(" · ");
};

export const buildScoreboardTopicDetailsRows = (
  item: ScoreboardItemSummary,
): Array<[string, string]> => {
  return [
    ["Best score", `${item.allTimeHigh}%`],
    ["Last completed", `${item.lastTimeHigh}%`],
    ["Latest score", `${item.latestRun?.normalizedScore ?? 0}%`],
    ["Latest completion", `${item.latestRun?.completionPercent ?? 0}%`],
    ["Topic completion", `${item.topicCompletionPercent}%`],
    ["Runs saved", String(item.totalRuns)],
    [
      "Saved progress",
      item.totalRuns === 0
        ? "no runs yet"
        : `${item.completedRuns} completed · ${item.partialRuns} partial`,
    ],
  ];
};

export const buildScoreboardItemView = (options: {
  modeSummary: ScoreboardModeSummary;
  itemSummary: ScoreboardItemSummary;
  questionPreviews?: ScoreboardDetailQuestionPreview[];
}): {
  title: string;
  lines: string[];
  sideMetrics: DashboardSideMetrics;
  renderer: "code";
} => {
  const latestRun = options.itemSummary.latestRun;
  const latestCompletedRun = options.itemSummary.latestCompletedRun;
  const recentRuns = [...options.itemSummary.sessions].slice(-8).reverse();

  const lines: string[] = [
    `${options.itemSummary.label}`,
    `${options.modeSummary.label} · ${options.itemSummary.topicLabel}`,
    "",
    "── Score snapshot ──",
    `All-time high: ${options.itemSummary.allTimeHigh}%`,
    `Last completed: ${options.itemSummary.lastTimeHigh}%`,
    latestRun === undefined
      ? "Latest run: none"
      : `Latest run: ${latestRun.completed ? "completed" : "partial"} · ${latestRun.normalizedScore}% · ${latestRun.earnedScore}/${latestRun.possibleScore}`,
    latestRun === undefined
      ? "Latest completion: 0%"
      : `Latest completion: ${latestRun.completionPercent}%`,
    "",
    "── Coverage ──",
    `Mode completion: ${options.modeSummary.completedItems}/${options.modeSummary.totalItems} (${options.modeSummary.completionPercent}%)`,
    `Topic completion: ${options.itemSummary.topicCompletionPercent}%`,
    `Runs saved: ${options.itemSummary.totalRuns} (${options.itemSummary.completedRuns} completed, ${options.itemSummary.partialRuns} partial)`,
    `Catalog footprint: ${pluralize(options.itemSummary.unitCount, options.itemSummary.unitLabel)}`,
  ];

  const modeTopic = options.modeSummary.topics.find((topic) => {
    return topic.topicLabel === options.itemSummary.topicLabel;
  });

  if (options.itemSummary.totalRuns === 0) {
    lines.push("", "── Run history ──", "No saved runs yet.");
  } else {
    lines.push("", "── Run history ──");
    for (const session of recentRuns) {
      lines.push(buildRunHistoryLine(session));
    }
  }

  if (latestRun !== undefined) {
    lines.push(
      "",
      `── Latest ${latestRun.completed ? "completed" : "partial"} run breakdown ──`,
      `Saved at ${formatDateTime(latestRun.endedAt)} · origin ${formatOrigin(latestRun)}`,
    );
    lines.push(...buildSectionLines(latestRun));
  }

  const sideMetrics: DashboardSideMetrics = {
    title: `Scoreboard · ${options.itemSummary.label}`,
    stageLabel: `${options.modeSummary.label} · ${options.itemSummary.topicLabel}`,
    progressPercent: latestRun?.completionPercent ?? 0,
    primaryMetricLabel: "Score",
    primaryMetricPercent:
      latestCompletedRun?.normalizedScore ?? latestRun?.normalizedScore ?? 0,
    rows: [
      ["Topic", options.itemSummary.topicLabel],
      [
        "Runs",
        `${options.itemSummary.totalRuns} total · ${options.itemSummary.completedRuns} done`,
      ],
      ["Best", `${options.itemSummary.allTimeHigh}%`],
      ["Last", `${options.itemSummary.lastTimeHigh}%`],
      [
        "Mode",
        `${options.modeSummary.completedItems}/${options.modeSummary.totalItems}`,
      ],
      ["Topic %", `${modeTopic?.completionPercent ?? 0}%`],
    ],
    detailLines: buildQuestionDetailLines(options.questionPreviews ?? []),
  };

  return {
    title: `Scoreboard · ${options.itemSummary.label}`,
    lines,
    sideMetrics,
    renderer: "code",
  };
};
