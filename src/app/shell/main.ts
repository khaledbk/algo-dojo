import {
  DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
  isPlaygroundExitSignal,
} from "@/app/dashboard/shared/navigationPolicy";
import { buildAllTopics, groupTopics } from "@/app/catalog/topics";
import { DASHBOARD_BREADCRUMB_ROOT } from "@/app/constants/dashboard";
import { DEFAULT_TRANSCRIPT_SPEED, SHELL_COPY } from "@/app/constants/shell";
import { EXAM_PRESETS } from "@/app/flows/modes/exam";
import { initAppDashboard } from "@/app/appDashboard";
import { buildPatternMenuDetails } from "@/app/services/patterns/presentation";
import { buildScoreboardCatalog } from "@/app/services/scoreboard/catalog";
import { getScoreboardRuntime } from "@/app/services/scoreboard/runtime";
import {
  getAppWorkflowCoordinator,
  resetAppWorkflowCoordinator,
} from "@/app/runtime/workflows/coordinator";
import { createDemoContext } from "@/app/shell/prompt/context";
import { loadStartupSnapshot, type StartupSnapshot } from "@/app/shell/startup";
import { playStartupSplash } from "@/app/shell/startup/splash";
import { showWelcomeScreen } from "@/app/shell/uiEffects";
import { resetAppStore } from "@/app/state";
import type { SelectOption } from "@/app/types/demo";
import {
  ALGORITHM_TOPIC_CATEGORY,
  ALGORITHM_TOPIC_CATEGORY_LABEL,
  ALGORITHM_TOPIC_CATEGORY_PREVIEW,
  LEARNING_MODE_DESCRIPTION,
  LEARNING_MODE_LABEL,
  TOPIC_GROUP,
  TOPIC_GROUP_LABEL,
  TOPIC_GROUP_PREVIEW,
  type AlgorithmTopicCategory,
  type ModeAdapter,
  type Topic,
  type TopicGroup,
} from "@/app/types/topic";

const GROUP_ORDER: TopicGroup[] = [
  "algorithms",
  "data-structures",
  "patterns",
  "knowledge",
  "challenges",
  "exam",
  "scoreboard",
];

type GroupSelection = SelectOption & { group: TopicGroup; topics: Topic[] };
type CategorySelection = SelectOption & {
  category: AlgorithmTopicCategory | string;
  topics: Topic[];
};
type TopicSelection = SelectOption & { topic: Topic };
type ModeSelection = SelectOption & { adapterIndex: number };

const CATEGORY_FALLBACK = "General";
const ALGORITHM_CATEGORY_ORDER: AlgorithmTopicCategory[] = [
  ALGORITHM_TOPIC_CATEGORY.practice,
  ALGORITHM_TOPIC_CATEGORY.measured,
];

export const resolveAutoLaunchBreadcrumbLabel = (options: {
  topic: Topic;
  adapter: ModeAdapter;
}): string => {
  if (
    options.topic.group === TOPIC_GROUP.knowledge &&
    (options.adapter.mode === "quiz" || options.adapter.mode === "assessment")
  ) {
    return "Topics";
  }

  return LEARNING_MODE_LABEL[options.adapter.mode];
};

/**
 * Group a flat topic list by display category. Order of categories is the
 * order each category is first encountered in the input list, so the catalog
 * controls presentation. Topics with no `category` are bucketed under "General".
 */
const groupTopicsByCategory = (topics: Topic[]): Map<string, Topic[]> => {
  const grouped = new Map<string, Topic[]>();
  for (const topic of topics) {
    const category = topic.category ?? CATEGORY_FALLBACK;
    const bucket = grouped.get(category);
    if (bucket === undefined) {
      grouped.set(category, [topic]);
    } else {
      bucket.push(topic);
    }
  }
  return grouped;
};

export const groupAlgorithmTopicsByCategory = (
  topics: Topic[],
): Map<AlgorithmTopicCategory, Topic[]> => {
  const grouped = new Map<AlgorithmTopicCategory, Topic[]>();

  for (const category of ALGORITHM_CATEGORY_ORDER) {
    grouped.set(category, []);
  }

  for (const topic of topics) {
    if (topic.algorithmCategory === undefined) {
      throw new Error(
        `Algorithm topic "${topic.key}" is missing algorithmCategory`,
      );
    }

    grouped.get(topic.algorithmCategory)?.push(topic);
  }

  return new Map(
    Array.from(grouped.entries()).filter(([, categoryTopics]) => {
      return categoryTopics.length > 0;
    }),
  );
};

const buildGroupItems = (grouped: Map<string, Topic[]>): GroupSelection[] => {
  return GROUP_ORDER.filter(
    (group) => (grouped.get(group)?.length ?? 0) > 0,
  ).map((group, index) => {
    const topics = grouped.get(group) ?? [];
    return {
      key: group,
      label: TOPIC_GROUP_LABEL[group],
      hint: String(index + 1),
      details: `${topics.length} topic${topics.length === 1 ? "" : "s"}`,
      lead: TOPIC_GROUP_PREVIEW[group],
      group,
      topics,
    };
  });
};

const buildAlgorithmCategoryItems = (topics: Topic[]): CategorySelection[] => {
  const grouped = groupAlgorithmTopicsByCategory(topics);

  return Array.from(grouped.entries()).map(
    ([category, categoryTopics], index) => {
      return {
        key: category,
        label: ALGORITHM_TOPIC_CATEGORY_LABEL[category],
        hint: String(index + 1),
        details: `${categoryTopics.length} topic${categoryTopics.length === 1 ? "" : "s"}`,
        lead: ALGORITHM_TOPIC_CATEGORY_PREVIEW[category],
        category,
        topics: categoryTopics,
      };
    },
  );
};

const buildTopicItems = (topics: Topic[]): TopicSelection[] => {
  return topics.map((topic, index) => {
    const modeBadges = topic.modes
      .map((mode) => LEARNING_MODE_LABEL[mode.mode])
      .join(" · ");
    const patternDetails =
      topic.group === TOPIC_GROUP.patterns
        ? buildPatternMenuDetails(topic.key)
        : undefined;

    return {
      key: topic.key,
      label: topic.label,
      hint: String(index + 1),
      details: patternDetails ?? [modeBadges, topic.description],
      lead:
        topic.group === TOPIC_GROUP.patterns
          ? [
              "Open one merged read-plus-run screen: source on the left, worked example on the right.",
            ]
          : undefined,
      topic,
    };
  });
};

const buildCategoryItems = (
  categories: Map<string, Topic[]>,
): CategorySelection[] => {
  return Array.from(categories.entries()).map(([category, topics], index) => {
    return {
      key: category,
      label: category,
      hint: String(index + 1),
      details: `${topics.length} topic${topics.length === 1 ? "" : "s"}`,
      category,
      topics,
    };
  });
};

const buildModeItems = (topic: Topic): ModeSelection[] => {
  return topic.modes.map((adapter, index) => {
    return {
      key: `${adapter.mode}-${index}`,
      label: LEARNING_MODE_LABEL[adapter.mode],
      hint: String(index + 1),
      details: adapter.hint ?? LEARNING_MODE_DESCRIPTION[adapter.mode],
      adapterIndex: index,
    };
  });
};

const resolveScopedTopics = (
  grouped: Map<TopicGroup, Topic[]>,
  options: {
    group: TopicGroup | undefined;
    algorithmCategory: AlgorithmTopicCategory | undefined;
    category: string | undefined;
  },
): Topic[] => {
  if (options.group === undefined) {
    return [];
  }

  let topics = grouped.get(options.group) ?? [];

  if (
    options.group === TOPIC_GROUP.algorithms &&
    options.algorithmCategory !== undefined
  ) {
    topics = topics.filter((topic) => {
      return topic.algorithmCategory === options.algorithmCategory;
    });
  }

  if (options.category !== undefined) {
    topics = groupTopicsByCategory(topics).get(options.category) ?? [];
  }

  return topics;
};

const requireTopic = (topics: Topic[], topicKey: string | undefined): Topic => {
  const topic = topics.find((candidate) => candidate.key === topicKey);
  if (topic === undefined) {
    throw new Error(
      `Root navigation topic "${topicKey ?? "unknown"}" is unavailable.`,
    );
  }

  return topic;
};

const runWithDashboard = async (startup: StartupSnapshot): Promise<void> => {
  const dashboard = initAppDashboard();
  const demoContext = createDemoContext(DEFAULT_TRANSCRIPT_SPEED);
  const workflowCoordinator = getAppWorkflowCoordinator();
  workflowCoordinator.sendRootNavigation({ type: "BOOTSTRAP_COMPLETE" });

  const buildCurrentGroupedTopics = (): Map<TopicGroup, Topic[]> => {
    const scoreboardRuntime = getScoreboardRuntime();

    if (scoreboardRuntime !== undefined) {
      scoreboardRuntime.replaceCatalog(
        buildScoreboardCatalog({
          repository: startup.repository,
          challengeManifests: startup.challengeManifests,
          examPresets: EXAM_PRESETS,
        }),
      );
    }

    return groupTopics(
      buildAllTopics({
        catalog: startup.catalog,
        repository: startup.repository,
        challengeManifests: startup.challengeManifests,
        scoreboardSummary: scoreboardRuntime?.getSummary(),
      }),
    ) as Map<TopicGroup, Topic[]>;
  };

  const runTopicMode = async (options: {
    adapter: ModeAdapter;
    topicLabel: string;
  }): Promise<void> => {
    dashboard.setActiveLearningMode(options.adapter.mode);
    dashboard.log(
      `${SHELL_COPY.demoLaunchPrefix}${options.topicLabel} (${LEARNING_MODE_LABEL[options.adapter.mode]})…`,
    );

    try {
      await options.adapter.run(demoContext);
    } catch (error) {
      if (isPlaygroundExitSignal(error)) {
        throw error;
      }

      dashboard.log(
        `${SHELL_COPY.demoFailurePrefix}${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      dashboard.setActiveLearningMode(undefined);
    }
  };

  try {
    while (true) {
      const grouped = buildCurrentGroupedTopics();
      const snapshot = workflowCoordinator.getRootNavigationSnapshot();
      const stateValue = String(snapshot.value);
      const groupKey = snapshot.context.group as TopicGroup | undefined;
      const algorithmCategory = snapshot.context.algorithmCategory as
        | AlgorithmTopicCategory
        | undefined;
      const categoryLabel = snapshot.context.category as string | undefined;
      const groupLabel =
        groupKey === undefined ? undefined : TOPIC_GROUP_LABEL[groupKey];
      const studyTrackLabel =
        algorithmCategory === undefined
          ? undefined
          : ALGORITHM_TOPIC_CATEGORY_LABEL[algorithmCategory];
      const categoryHeader =
        groupKey === undefined
          ? undefined
          : algorithmCategory === undefined
            ? TOPIC_GROUP_PREVIEW[groupKey]
            : ALGORITHM_TOPIC_CATEGORY_PREVIEW[algorithmCategory];
      const categoryCrumbs = [
        DASHBOARD_BREADCRUMB_ROOT,
        ...(groupLabel === undefined ? [] : [groupLabel]),
        ...(studyTrackLabel === undefined ? [] : [studyTrackLabel]),
      ];
      const groupTopics = resolveScopedTopics(grouped, {
        group: groupKey,
        algorithmCategory,
        category: undefined,
      });
      const categories = groupTopicsByCategory(groupTopics);
      const onlyCategory = categories.size <= 1;
      const scopedTopics = resolveScopedTopics(grouped, {
        group: groupKey,
        algorithmCategory,
        category: categoryLabel,
      });

      if (stateValue === "exited") {
        break;
      }

      if (stateValue === "failed") {
        throw new Error(
          snapshot.context.error === undefined
            ? "Root navigation workflow failed."
            : String(snapshot.context.error),
        );
      }

      if (stateValue === "runningMode") {
        throw new Error(
          "Root navigation should transition through launchingMode, not idle in runningMode.",
        );
      }

      if (stateValue === "groupPicker") {
        dashboard.endAlgorithmSession();
        dashboard.setActiveLearningMode(undefined);
        dashboard.setBreadcrumb([DASHBOARD_BREADCRUMB_ROOT]);
        dashboard.setSideMetrics(null);
        dashboard.startLogSection("Learning Modes");

        const groupChoice = await dashboard.showMenu(
          "Pick a study area",
          buildGroupItems(grouped),
          {
            exitLabel: SHELL_COPY.categoryMenuExitLabel,
            confirmExit: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
            headerNote: [
              "Each topic exposes one or more Learning Modes.",
              "Read · Run · Trace · Benchmark · Quiz · Assessment · Challenge · Exam · Scoreboard.",
            ],
          },
        );

        if (groupChoice === "exit" || groupChoice === "back") {
          workflowCoordinator.sendRootNavigation({ type: "EXIT" });
          continue;
        }

        workflowCoordinator.sendRootNavigation({
          type: "SELECT_GROUP",
          group: groupChoice.group,
        });
        continue;
      }

      if (stateValue === "algorithmCategoryPicker") {
        if (groupKey === undefined) {
          throw new Error(
            "Algorithm category picker requires a selected group.",
          );
        }

        dashboard.endAlgorithmSession();
        dashboard.setBreadcrumb(categoryCrumbs);
        dashboard.startLogSection(groupLabel ?? "Study areas");

        const algorithmCategoryChoice = await dashboard.showMenu(
          `Pick a study track in ${groupLabel ?? "Algorithms"}`,
          buildAlgorithmCategoryItems(grouped.get(groupKey) ?? []),
          {
            backLabel: "Back to study areas",
            exitLabel: SHELL_COPY.demoMenuExitLabel,
            confirmExit: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
            headerNote: TOPIC_GROUP_PREVIEW[groupKey],
          },
        );

        if (algorithmCategoryChoice === "exit") {
          workflowCoordinator.sendRootNavigation({ type: "EXIT" });
          continue;
        }

        if (algorithmCategoryChoice === "back") {
          workflowCoordinator.sendRootNavigation({ type: "BACK" });
          continue;
        }

        workflowCoordinator.sendRootNavigation({
          type: "SELECT_ALGORITHM_CATEGORY",
          category: algorithmCategoryChoice.category as AlgorithmTopicCategory,
        });
        continue;
      }

      if (stateValue === "categoryPicker") {
        if (groupKey === undefined) {
          throw new Error("Category picker requires a selected group.");
        }

        dashboard.endAlgorithmSession();

        if (onlyCategory) {
          workflowCoordinator.sendRootNavigation({ type: "SKIP_CATEGORY" });
          continue;
        }

        dashboard.setBreadcrumb(categoryCrumbs);
        dashboard.startLogSection(categoryCrumbs.slice(1).join(" › "));

        const categoryChoice = await dashboard.showMenu(
          `Pick a category in ${studyTrackLabel ?? groupLabel ?? "Topics"}`,
          buildCategoryItems(categories),
          {
            backLabel:
              groupKey === TOPIC_GROUP.algorithms
                ? "Back to study tracks"
                : "Back to study areas",
            exitLabel: SHELL_COPY.demoMenuExitLabel,
            confirmExit: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
            headerNote: categoryHeader,
          },
        );

        if (categoryChoice === "exit") {
          workflowCoordinator.sendRootNavigation({ type: "EXIT" });
          continue;
        }

        if (categoryChoice === "back") {
          workflowCoordinator.sendRootNavigation({ type: "BACK" });
          continue;
        }

        workflowCoordinator.sendRootNavigation({
          type: "SELECT_CONTENT_CATEGORY",
          category: String(categoryChoice.category),
        });
        continue;
      }

      if (stateValue === "topicPicker") {
        if (groupKey === undefined) {
          throw new Error("Topic picker requires a selected group.");
        }

        dashboard.endAlgorithmSession();

        const topicCrumbs = [
          ...categoryCrumbs,
          ...(categoryLabel === undefined ? [] : [categoryLabel]),
        ];
        dashboard.setBreadcrumb(topicCrumbs);
        dashboard.startLogSection(topicCrumbs.slice(1).join(" › "));

        const topicChoice = await dashboard.showMenu(
          categoryLabel === undefined
            ? `Pick a topic in ${studyTrackLabel ?? groupLabel ?? "Topics"}`
            : `Pick a topic in ${categoryLabel}`,
          buildTopicItems(scopedTopics),
          {
            backLabel: onlyCategory
              ? groupKey === TOPIC_GROUP.algorithms
                ? "Back to study tracks"
                : "Back to study areas"
              : "Back to categories",
            exitLabel: SHELL_COPY.demoMenuExitLabel,
            confirmExit: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
            headerNote: categoryHeader,
          },
        );

        if (topicChoice === "exit") {
          workflowCoordinator.sendRootNavigation({ type: "EXIT" });
          continue;
        }

        if (topicChoice === "back") {
          workflowCoordinator.sendRootNavigation({ type: "BACK" });
          continue;
        }

        workflowCoordinator.sendRootNavigation({
          type: "SELECT_TOPIC",
          topic: topicChoice.topic.key,
          autoLaunchMode:
            topicChoice.topic.modes.length === 1
              ? topicChoice.topic.modes[0]?.mode
              : undefined,
        });
        continue;
      }

      if (stateValue === "modePicker") {
        const topic = requireTopic(
          scopedTopics,
          snapshot.context.topic as string,
        );
        dashboard.setBreadcrumb([
          ...categoryCrumbs,
          ...(categoryLabel === undefined ? [] : [categoryLabel]),
          topic.label,
        ]);
        dashboard.startLogSection(topic.label);

        const modeChoice = await dashboard.showMenu(
          `Pick a Learning Mode for ${topic.label}`,
          buildModeItems(topic),
          {
            backLabel: "Back to topics",
            exitLabel: SHELL_COPY.demoMenuExitLabel,
            confirmExit: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
            headerNote: [
              topic.description,
              `Available modes: ${topic.modes
                .map((mode) => LEARNING_MODE_LABEL[mode.mode])
                .join(" · ")}`,
            ],
          },
        );

        if (modeChoice === "exit") {
          workflowCoordinator.sendRootNavigation({ type: "EXIT" });
          continue;
        }

        if (modeChoice === "back") {
          workflowCoordinator.sendRootNavigation({ type: "BACK" });
          continue;
        }

        workflowCoordinator.sendRootNavigation({
          type: "SELECT_MODE",
          mode: topic.modes[modeChoice.adapterIndex]?.mode ?? "",
        });
        continue;
      }

      if (stateValue === "launchingMode") {
        const topic = requireTopic(
          scopedTopics,
          snapshot.context.topic as string,
        );
        const adapter = topic.modes.find((candidate) => {
          return candidate.mode === snapshot.context.mode;
        });

        if (adapter === undefined) {
          throw new Error(
            `Topic "${topic.key}" is missing mode "${String(snapshot.context.mode)}".`,
          );
        }

        const breadcrumbLabel =
          snapshot.context.autoLaunchMode === undefined
            ? LEARNING_MODE_LABEL[adapter.mode]
            : resolveAutoLaunchBreadcrumbLabel({
                topic,
                adapter,
              });

        dashboard.setBreadcrumb([
          ...categoryCrumbs,
          ...(categoryLabel === undefined ? [] : [categoryLabel]),
          topic.label,
          breadcrumbLabel,
        ]);
        dashboard.startLogSection(`${topic.label} › ${breadcrumbLabel}`);
        workflowCoordinator.sendRootNavigation({ type: "MODE_LAUNCHED" });
        await runTopicMode({
          adapter,
          topicLabel: topic.label,
        });
        workflowCoordinator.sendRootNavigation({ type: "MODE_FINISHED" });
        continue;
      }

      throw new Error(`Unhandled root navigation state "${stateValue}".`);
    }
  } catch (error) {
    if (isPlaygroundExitSignal(error)) {
      workflowCoordinator.sendRootNavigation({ type: "EXIT" });
      dashboard.destroy();
      return;
    }

    throw error;
  }

  dashboard.destroy();
};

export const main = async (): Promise<void> => {
  resetAppStore();
  resetAppWorkflowCoordinator();
  const startup = await playStartupSplash({
    load: (reportProgress) =>
      loadStartupSnapshot({
        onProgress: reportProgress,
      }),
  });
  getAppWorkflowCoordinator().sendStartup({ type: "STARTUP_COMPLETE" });

  await showWelcomeScreen(startup.repository.summary, {
    skipLoadingState: true,
  });

  const dashboard = initAppDashboard();
  dashboard.startLogSection("Startup");
  dashboard.log(SHELL_COPY.appTitle);
  for (const line of startup.activityLogLines) {
    dashboard.log(line);
  }
  await runWithDashboard(startup);
};
