import { buildAllTopics, groupTopics } from "@/app/catalog/topics";
import { readCatalog, type Catalog } from "@/app/catalog/catalogReader";
import {
  rememberAiReviewStartupPreflight,
  runAiReviewStartupPreflight,
  type AiReviewStartupPreflight,
} from "@/app/services/system/aiPreflight";
import { SHELL_COPY } from "@/app/constants/shell";
import { WELCOME_SCREEN_COPY } from "@/app/constants/ui";
import {
  loadContentRepository,
  formatContentSummary,
  type ContentRepositoryLoadEvent,
} from "@/content/repository";
import type { ContentRepository } from "@/content/types";
import {
  loadAllChallengeManifests,
  type ChallengeManifest,
  type ChallengeManifestLoadEvent,
} from "@/challenges/registry";
import { EXAM_PRESETS } from "@/app/flows/modes/exam";
import { buildScoreboardCatalog } from "@/app/services/scoreboard/catalog";
import { initScoreboardRuntime } from "@/app/services/scoreboard/runtime";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import type { Topic, TopicGroup } from "@/app/types/topic";

export type StartupProgressEvent = {
  done: number;
  total: number;
  sectionLabel: string;
  categoryLabel?: string;
  itemLabel: string;
};

export type StartupSnapshot = {
  catalog: Catalog;
  repository: ContentRepository;
  challengeManifests: ChallengeManifest[];
  topics: Topic[];
  groupedTopics: Map<TopicGroup, Topic[]>;
  aiPreflight: AiReviewStartupPreflight;
  activityLogLines: string[];
};

const humanizeStartupLabel = (value: string): string => {
  return value
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const toSectionLabel = (sectionName: string): string => {
  return humanizeStartupLabel(sectionName);
};

const toCategoryLabel = (categoryName: string): string => {
  return humanizeStartupLabel(categoryName);
};

export const formatStartupProgressLine = (
  event: Pick<
    StartupProgressEvent,
    "sectionLabel" | "categoryLabel" | "itemLabel"
  >,
): string => {
  const scope =
    event.categoryLabel === undefined
      ? event.sectionLabel
      : `${event.sectionLabel} / ${event.categoryLabel}`;
  return `${scope} - ${event.itemLabel}`;
};

const countCatalogItems = (catalog: Catalog): number => {
  return catalog.sections.reduce((sum, section) => {
    return (
      sum +
      section.categories.reduce((categorySum, category) => {
        return categorySum + category.items.length;
      }, 0)
    );
  }, 0);
};

const pushUniqueLogLine = (lines: string[], value: string): string[] => {
  if (lines[lines.length - 1] === value) {
    return lines;
  }

  return [...lines, value];
};

const asGroupedTopics = (topics: Topic[]): Map<TopicGroup, Topic[]> => {
  return groupTopics(topics) as Map<TopicGroup, Topic[]>;
};

export const loadStartupSnapshot = async (
  options: {
    onProgress?: (event: StartupProgressEvent) => void;
    env?: NodeJS.ProcessEnv;
    fetchImpl?: typeof fetch;
    now?: () => number;
  } = {},
): Promise<StartupSnapshot> => {
  const workflowCoordinator = getAppWorkflowCoordinator();
  const catalog = readCatalog();
  workflowCoordinator.sendStartup({ type: "CATALOG_INDEXED" });
  const total = Math.max(1, countCatalogItems(catalog) + 1);
  let done = 0;
  let activityLogLines: string[] = [
    WELCOME_SCREEN_COPY.subtitle,
    WELCOME_SCREEN_COPY.guidance,
  ];

  const advance = (
    sectionLabel: string,
    categoryLabel: string | undefined,
    itemLabel: string,
  ) => {
    done += 1;
    options.onProgress?.({
      done,
      total,
      sectionLabel,
      categoryLabel,
      itemLabel,
    });
  };

  const repository = loadContentRepository({
    catalog,
    onModuleLoaded(event: ContentRepositoryLoadEvent) {
      const sectionLabel = toSectionLabel(event.section);
      const categoryLabel = toCategoryLabel(event.category);
      const progressLine = formatStartupProgressLine({
        sectionLabel,
        categoryLabel,
        itemLabel: event.label,
      });
      activityLogLines = pushUniqueLogLine(
        activityLogLines,
        `Indexed ${progressLine}`,
      );
      advance(sectionLabel, categoryLabel, event.label);
    },
  });
  workflowCoordinator.sendStartup({ type: "CONTENT_LOADED" });

  const challengeManifests = loadAllChallengeManifests({
    catalog,
    onManifestLoaded(event: ChallengeManifestLoadEvent) {
      const sectionLabel = toSectionLabel("challenges");
      const categoryLabel = toCategoryLabel(event.category);
      const progressLine = formatStartupProgressLine({
        sectionLabel,
        categoryLabel,
        itemLabel: event.label,
      });
      activityLogLines = pushUniqueLogLine(
        activityLogLines,
        `Indexed ${progressLine}`,
      );
      advance(sectionLabel, categoryLabel, event.label);
    },
  });
  workflowCoordinator.sendStartup({ type: "CHALLENGES_LOADED" });

  const scoreboardRuntime = initScoreboardRuntime({
    catalog: buildScoreboardCatalog({
      repository,
      challengeManifests,
      examPresets: EXAM_PRESETS,
    }),
  });
  workflowCoordinator.sendStartup({ type: "SCOREBOARD_READY" });

  const topics = buildAllTopics({
    catalog,
    repository,
    challengeManifests,
    scoreboardSummary: scoreboardRuntime.getSummary(),
    onCatalogTopicLoaded(event) {
      const sectionLabel = toSectionLabel(event.section);
      const categoryLabel = toCategoryLabel(event.category);
      const progressLine = formatStartupProgressLine({
        sectionLabel,
        categoryLabel,
        itemLabel: event.label,
      });
      activityLogLines = pushUniqueLogLine(
        activityLogLines,
        `Indexed ${progressLine}`,
      );
      advance(sectionLabel, categoryLabel, event.label);
    },
  });

  const aiPreflight = rememberAiReviewStartupPreflight(
    await runAiReviewStartupPreflight({
      env: options.env,
      fetchImpl: options.fetchImpl,
      now: options.now,
      warmup: true,
    }),
  );
  workflowCoordinator.sendStartup({ type: "AI_PREFLIGHT_READY" });

  advance("ai", "preflight", aiPreflight.summary);

  activityLogLines = pushUniqueLogLine(
    activityLogLines,
    formatContentSummary(repository),
  );
  activityLogLines = pushUniqueLogLine(activityLogLines, aiPreflight.summary);
  activityLogLines = pushUniqueLogLine(activityLogLines, aiPreflight.detail);
  activityLogLines = pushUniqueLogLine(
    activityLogLines,
    "Scoreboard ready: encrypted local ledger loaded.",
  );
  activityLogLines = pushUniqueLogLine(
    activityLogLines,
    SHELL_COPY.navigationHint,
  );

  return {
    catalog,
    repository,
    challengeManifests,
    topics,
    groupedTopics: asGroupedTopics(topics),
    aiPreflight,
    activityLogLines,
  };
};
