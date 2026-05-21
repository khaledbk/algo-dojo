import chalk from "chalk";
import type { SerializedTopicSummary } from "@/app/state/session/types";
import {
  ALGORITHM_TOPIC_CATEGORY_LABEL,
  LEARNING_MODE_LABEL,
  TOPIC_GROUP,
  type Topic,
} from "@/app/types/topic";
import { MAIN_WIDTH_RATIO } from "@/app/dashboard/ink/constants";
import { theme } from "@/utils/terminalTheme";
import { padAnsi, wrapAnsiLine } from "@/app/ink/text";
import type {
  DashboardState,
  MenuItemView,
  MenuState,
} from "@/app/dashboard/ink/types";
import {
  buildRightAlignedFrameTitle,
  resolveActiveMode,
} from "@/app/dashboard/ink/view-model/shared";
import { getDashboardMainRegionHeightRows } from "@/app/dashboard/shared/layout";
import { shouldShowDashboardActivityLog } from "@/app/dashboard/shared/activityLogPolicy";

type MenuTopicSelection = { label: string; topics: Topic[] };
type MenuSingleTopicSelection = { topic: Topic };
type MenuModeSelection = { adapterIndex: number };
type DetailsTableColumn = {
  title: string;
  minWidth: number;
  weight: number;
};

type DetailsTableSection = {
  title: string;
  columns: DetailsTableColumn[];
  rows: string[][];
};

type DetailsListGroup = {
  title?: string;
  note?: string;
  topics: string[];
};

type DetailsListSection = {
  title?: string;
  groups: DetailsListGroup[];
};

type DetailsTopicView = SerializedTopicSummary | Topic;

const isTopicSelectionWithTopics = (
  value: unknown,
): value is MenuTopicSelection => {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray((value as MenuTopicSelection).topics)
  );
};

const isSingleTopicSelection = (
  value: unknown,
): value is MenuSingleTopicSelection => {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as MenuSingleTopicSelection).topic === "object"
  );
};

const isModeSelection = (value: unknown): value is MenuModeSelection => {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as MenuModeSelection).adapterIndex === "number"
  );
};

const readTopicsDetailsView = (
  item: MenuItemView,
): DetailsTopicView[] | undefined => {
  if (item.detailsView?.kind === "topics") {
    return item.detailsView.topics;
  }

  if (
    item.original !== undefined &&
    isTopicSelectionWithTopics(item.original)
  ) {
    return item.original.topics;
  }

  return undefined;
};

const readTopicDetailsView = (
  item: MenuItemView,
): DetailsTopicView | undefined => {
  if (item.detailsView?.kind === "topic") {
    return item.detailsView.topic;
  }

  if (item.original !== undefined && isSingleTopicSelection(item.original)) {
    return item.original.topic;
  }

  return undefined;
};

const buildTableColumnWidths = (
  width: number,
  columns: DetailsTableColumn[],
): number[] => {
  const separatorWidth = columns.length + 1;
  const widths = columns.map((column) => column.minWidth);
  let remainingWidth = Math.max(
    0,
    width - separatorWidth - widths.reduce((sum, current) => sum + current, 0),
  );
  const totalWeight = columns.reduce((sum, column) => sum + column.weight, 0);

  for (let index = 0; index < columns.length; index += 1) {
    if (remainingWidth === 0) {
      break;
    }

    const share = Math.floor(
      (remainingWidth * columns[index].weight) / totalWeight,
    );
    widths[index] += share;
    remainingWidth -= share;
  }

  let index = 0;
  while (remainingWidth > 0) {
    widths[index % widths.length] += 1;
    remainingWidth -= 1;
    index += 1;
  }

  return widths;
};

const renderDetailsTable = (options: {
  width: number;
  section: DetailsTableSection;
}): string[] => {
  const widths = buildTableColumnWidths(options.width, options.section.columns);
  const separator = chalk.green(
    `├${widths.map((width) => "─".repeat(width)).join("┼")}┤`,
  );
  const header = chalk.green(
    `│${options.section.columns
      .map((column, index) => padAnsi(chalk.bold(column.title), widths[index]))
      .join(chalk.green("│"))}│`,
  );

  const body = options.section.rows.flatMap((row, rowIndex) => {
    const wrappedCells = row.map((cell, cellIndex) => {
      return wrapAnsiLine(cell, widths[cellIndex], { hard: true });
    });
    const rowHeight = Math.max(1, ...wrappedCells.map((cell) => cell.length));
    const lines = Array.from({ length: rowHeight }, (_, lineIndex) => {
      const cells = wrappedCells.map((cellLines, cellIndex) => {
        return padAnsi(
          theme.value(cellLines[lineIndex] ?? ""),
          widths[cellIndex],
        );
      });

      return `${chalk.green("│")}${cells.join(chalk.green("│"))}${chalk.green("│")}`;
    });

    if (rowIndex === options.section.rows.length - 1) {
      return lines;
    }

    return [...lines, separator];
  });

  return [
    chalk.bold.cyan(options.section.title),
    "",
    header,
    separator,
    ...body,
  ];
};

const renderMenuDetailsLines = (menu: MenuState): string[] => {
  const selected = menu.items[menu.selectedIndex];
  const lines: string[] = [chalk.bold.cyan(menu.title)];
  const notes =
    menu.navigation?.headerNote === undefined
      ? []
      : Array.isArray(menu.navigation.headerNote)
        ? menu.navigation.headerNote
        : [menu.navigation.headerNote];

  if (notes.length > 0) {
    for (const note of notes) {
      lines.push(chalk.gray(note));
    }
    lines.push("");
  }

  if (selected !== undefined) {
    lines.push(chalk.bold.yellow(selected.label));
    const details = Array.isArray(selected.details)
      ? selected.details
      : selected.details === undefined
        ? []
        : [selected.details];
    if (details.length > 0) {
      lines.push("");
      lines.push(...details);
    }
  }

  return lines;
};

const buildTopicModeSummary = (
  topics: DetailsTopicView[],
): string | undefined => {
  const labels: string[] = [];

  for (const topic of topics) {
    for (const mode of topic.modes) {
      const label = LEARNING_MODE_LABEL[mode.mode];
      if (!labels.includes(label)) {
        labels.push(label);
      }
    }
  }

  if (labels.length === 0) {
    return undefined;
  }

  return `${labels.length === 1 ? "Mode" : "Modes"}: ${labels.join(" · ")}`;
};

const buildTopicListGroups = (
  topics: DetailsTopicView[],
): DetailsListGroup[] => {
  const categories = new Map<string, DetailsTopicView[]>();

  for (const topic of topics) {
    const category = topic.category ?? "";
    const bucket = categories.get(category) ?? [];
    bucket.push(topic);
    categories.set(category, bucket);
  }

  if (categories.size <= 1) {
    return [
      {
        note: buildTopicModeSummary(topics),
        topics: topics.map((topic) => topic.label),
      },
    ];
  }

  return Array.from(categories.entries()).map(([title, categoryTopics]) => {
    return {
      title,
      note: buildTopicModeSummary(categoryTopics),
      topics: categoryTopics.map((topic) => topic.label),
    };
  });
};

const buildTopicListSections = (
  topics: DetailsTopicView[],
): DetailsListSection[] => {
  const algorithmGroups = new Map<string, DetailsTopicView[]>();
  for (const topic of topics) {
    if (topic.algorithmCategory !== undefined) {
      const groupLabel =
        ALGORITHM_TOPIC_CATEGORY_LABEL[topic.algorithmCategory];
      const bucket = algorithmGroups.get(groupLabel) ?? [];
      bucket.push(topic);
      algorithmGroups.set(groupLabel, bucket);
    }
  }

  if (algorithmGroups.size > 1) {
    return Array.from(algorithmGroups.entries()).map(
      ([title, sectionTopics]) => {
        return {
          title,
          groups: buildTopicListGroups(sectionTopics),
        };
      },
    );
  }

  return [
    {
      groups: buildTopicListGroups(topics),
    },
  ];
};

const buildScoreboardTopicTableSections = (
  topics: DetailsTopicView[],
): DetailsTableSection[] => {
  const categories = Array.from(
    new Set(topics.map((topic) => topic.category ?? "General")),
  );
  const includeCategory = categories.length > 1;

  return [
    {
      title: "Topics",
      columns: includeCategory
        ? [
            { title: "Category", minWidth: 14, weight: 2 },
            { title: "Topic", minWidth: 18, weight: 3 },
            { title: "Progress", minWidth: 28, weight: 4 },
          ]
        : [
            { title: "Topic", minWidth: 22, weight: 3 },
            { title: "Progress", minWidth: 28, weight: 4 },
          ],
      rows: topics.map((topic) => {
        const progress = topic.hint ?? topic.description;

        return includeCategory
          ? [topic.category ?? "General", topic.label, progress]
          : [topic.label, progress];
      }),
    },
  ];
};

const renderTopicListSections = (options: {
  width: number;
  sections: DetailsListSection[];
}): string[] => {
  return options.sections.flatMap((section, sectionIndex) => {
    const lines: string[] = [];

    if (section.title !== undefined) {
      lines.push(chalk.bold.cyan(section.title), "");
    }

    section.groups.forEach((group, groupIndex) => {
      if (group.title !== undefined) {
        lines.push(chalk.bold.green(group.title));
      }

      if (group.note !== undefined) {
        lines.push(chalk.gray(group.note));
      }

      if (group.title !== undefined || group.note !== undefined) {
        lines.push("");
      }

      lines.push(
        ...wrapAnsiLine(
          group.topics
            .map((topic) => theme.value(topic))
            .join(chalk.gray(" · ")),
          options.width,
        ),
      );

      if (groupIndex < section.groups.length - 1) {
        lines.push("");
      }
    });

    return [
      ...(sectionIndex === 0
        ? []
        : ["", chalk.green("─".repeat(options.width)), ""]),
      ...lines,
    ];
  });
};

const buildTopicDetailsLines = (
  topic: DetailsTopicView,
  width: number,
): string[] => {
  const scoreboardSection: DetailsTableSection | null =
    topic.group === TOPIC_GROUP.scoreboard && topic.detailsRows !== undefined
      ? {
          title: "Score details",
          columns: [
            { title: "Metric", minWidth: 14, weight: 1 },
            { title: "Value", minWidth: 28, weight: 3 },
          ],
          rows: topic.detailsRows,
        }
      : null;

  if (topic.group === TOPIC_GROUP.scoreboard) {
    const scoreDetails =
      scoreboardSection === null
        ? []
        : renderDetailsTable({
            width,
            section: scoreboardSection,
          });

    return [
      ...wrapAnsiLine(chalk.gray(topic.description), width),
      "",
      ...scoreDetails,
    ];
  }

  const contextBits = [
    ...(topic.algorithmCategory === undefined
      ? []
      : [ALGORITHM_TOPIC_CATEGORY_LABEL[topic.algorithmCategory]]),
    ...(topic.category === undefined ? [] : [topic.category]),
  ];

  return [
    ...(contextBits.length === 0
      ? []
      : [chalk.gray(contextBits.join(" · ")), ""]),
    ...wrapAnsiLine(theme.value(topic.description), width),
  ];
};

const buildModeMenuDetailsLines = (
  menu: MenuState,
  width: number,
): string[] => {
  const selected = menu.items[menu.selectedIndex];

  if (selected === undefined) {
    return [];
  }

  const headerNotes =
    menu.navigation?.headerNote === undefined
      ? []
      : Array.isArray(menu.navigation.headerNote)
        ? menu.navigation.headerNote
        : [menu.navigation.headerNote];
  const detailLines = Array.isArray(selected.details)
    ? selected.details
    : selected.details === undefined
      ? []
      : [selected.details];
  const lines: string[] = [];

  if (headerNotes[0] !== undefined) {
    lines.push(...wrapAnsiLine(chalk.gray(headerNotes[0]), width), "");
  }

  lines.push(chalk.bold.yellow(selected.label));

  if (detailLines.length > 0) {
    lines.push("");
    for (const detail of detailLines) {
      lines.push(...wrapAnsiLine(theme.value(detail), width));
    }
  }

  return lines;
};

export const getMenuDetailsPaneWidth = (screenWidth: number): number => {
  return Math.max(
    16,
    screenWidth - Math.max(24, Math.floor(screenWidth * MAIN_WIDTH_RATIO)),
  );
};

export const getMenuDetailsPaneHeight = (
  state: DashboardState,
  screenHeight: number,
): number => {
  const showLog = shouldShowDashboardActivityLog({
    activeMode: resolveActiveMode(state),
    activeLearningMode: state.activeLearningMode,
  });

  return Math.max(
    1,
    getDashboardMainRegionHeightRows(screenHeight, showLog) - 2,
  );
};

export const getMenuDetailsView = (options: {
  menu: MenuState;
  width: number;
  height: number;
  scroll: number;
}): { title: string; lines: string[]; maxScroll: number } => {
  const selected = options.menu.items[options.menu.selectedIndex];
  const contentWidth = Math.max(1, options.width - 2);

  let titleLeft = selected?.label ?? options.menu.title;
  let rawLines: string[];

  const topicsDetailsView =
    selected === undefined ? undefined : readTopicsDetailsView(selected);
  const topicDetailsView =
    selected === undefined ? undefined : readTopicDetailsView(selected);

  if (topicsDetailsView !== undefined) {
    const topics = topicsDetailsView;
    titleLeft = `${selected.label} · ${topics.length} topic${topics.length === 1 ? "" : "s"}`;
    rawLines = topics.every((topic) => topic.group === TOPIC_GROUP.scoreboard)
      ? buildScoreboardTopicTableSections(topics).flatMap((section, index) => {
          const sectionGap = "";
          const sectionDivider = chalk.green("─".repeat(contentWidth));

          return [
            ...(index === 0 ? [] : [sectionGap, sectionDivider, sectionGap]),
            ...renderDetailsTable({ width: contentWidth, section }),
          ];
        })
      : renderTopicListSections({
          width: contentWidth,
          sections: buildTopicListSections(topics),
        });
  } else if (topicDetailsView !== undefined) {
    const topic = topicDetailsView;
    titleLeft =
      topic.group === TOPIC_GROUP.scoreboard
        ? `${topic.label} · score history`
        : topic.label;
    rawLines = buildTopicDetailsLines(topic, contentWidth);
  } else if (
    selected !== undefined &&
    isModeSelection(selected.original) &&
    options.menu.items.every((item) => isModeSelection(item.original))
  ) {
    const topicLabel = options.menu.title.replace(
      /^Pick a Learning Mode for /,
      "",
    );
    titleLeft = topicLabel;
    rawLines = buildModeMenuDetailsLines(options.menu, contentWidth);
  } else {
    rawLines = renderMenuDetailsLines(options.menu).flatMap((line) => {
      return line.length === 0 ? [""] : wrapAnsiLine(line, contentWidth);
    });
  }

  if (rawLines.length === 0) {
    rawLines = [chalk.gray("No catalogue details for this selection.")];
  }

  rawLines = ["", ...rawLines];

  const maxScroll = Math.max(0, rawLines.length - Math.max(1, options.height));
  const scroll = Math.max(0, Math.min(options.scroll, maxScroll));
  const end = Math.min(scroll + Math.max(1, options.height), rawLines.length);

  return {
    title: buildRightAlignedFrameTitle({
      left: titleLeft,
      width: options.width,
      right: maxScroll > 0 ? "+/- details" : undefined,
    }),
    lines: rawLines.slice(scroll, end),
    maxScroll,
  };
};
