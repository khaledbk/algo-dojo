import {
  readCatalog,
  topicsFromCatalog,
  type Catalog,
  type CatalogTopicLoadEvent,
} from "@/app/catalog/catalogReader";
import { dataStructureTopicSource } from "@/app/catalog/sources/dataStructureTopicSource";
import { examTopicSource } from "@/app/catalog/sources/examTopicSource";
import { buildScoreboardTopics } from "@/app/catalog/scoreboardTopics";
import {
  buildMeasuredComparisonTopics,
  measuredAlgorithmTopicSource,
} from "@/app/catalog/sources/measuredAlgorithmTopicSource";
import { patternTopicSource } from "@/app/catalog/sources/patternTopicSource";
import { practiceAlgorithmTopicSource } from "@/app/catalog/sources/practiceAlgorithmTopicSource";
import { buildQuizModuleDemos } from "@/app/flows/knowledge/quiz";
import { buildAssessmentModuleDemos } from "@/app/flows/knowledge/assessment";
import { loadContentRepository } from "@/content/repository";
import type {
  ContentRepository,
  QuizModule,
  AssessmentModule,
} from "@/content/types";
import {
  loadAllChallengeManifests,
  type ChallengeManifest,
} from "@/challenges/registry";
import {
  LEARNING_MODE,
  TOPIC_GROUP,
  type LearningMode,
  type Topic,
} from "@/app/types/topic";
import { EXAM_PRESETS } from "@/app/flows/modes/exam";
import type {
  Demo,
  DemoContext,
  DemoRunResult,
  SelectOption,
} from "@/app/types/demo";
import { buildScoreboardCatalog } from "@/app/services/scoreboard/catalog";
import { createEmptyScoreboardState } from "@/app/services/scoreboard/persistence";
import { buildScoreboardSummary } from "@/app/services/scoreboard/presentation";
import type { ScoreboardSummary } from "@/app/services/scoreboard/types";

type KnowledgeModule = {
  topic: string;
  moduleLabel: string;
  questions: Array<unknown>;
};

type KnowledgeSelection = SelectOption & { demo: Demo };

const slugifyKnowledgeTopic = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
};

const groupKnowledgeModulesByTopic = <T extends KnowledgeModule>(
  modules: T[],
): Map<string, T[]> => {
  const grouped = new Map<string, T[]>();

  for (const module of modules) {
    const bucket = grouped.get(module.topic);
    if (bucket === undefined) {
      grouped.set(module.topic, [module]);
      continue;
    }
    bucket.push(module);
  }

  return grouped;
};

const buildKnowledgeSelections = (demos: Demo[]): KnowledgeSelection[] => {
  return demos.map((demo) => {
    return {
      key: demo.key,
      label: demo.label,
      details: demo.details,
      demo,
    };
  });
};

const runKnowledgeModuleMenu = async (
  context: DemoContext,
  title: string,
  demos: Demo[],
  topicLabel: string,
): Promise<DemoRunResult | void> => {
  const options = buildKnowledgeSelections(demos);

  while (true) {
    const selection = await context.promptForSelection(title, options, {
      backLabel: "Back to topics",
      headerNote: [
        `Topic: ${topicLabel}`,
        `${demos.length} module${demos.length === 1 ? "" : "s"} available in this topic.`,
      ],
    });

    if (selection === "back") {
      return "back";
    }

    const result = await selection.demo.run(context);
    if (result === "back") {
      continue;
    }
  }
};

const buildKnowledgeTopics = <T extends KnowledgeModule>(options: {
  modules: T[];
  category: string;
  mode: LearningMode;
  noun: string;
  buildDemos: (modules: T[]) => Demo[];
}): Topic[] => {
  return Array.from(
    groupKnowledgeModulesByTopic(options.modules).entries(),
  ).map(([topicLabel, modules]) => {
    const demos = options.buildDemos(modules);
    const questionCount = modules.reduce((total, module) => {
      return total + module.questions.length;
    }, 0);

    return {
      key: `knowledge-${options.mode}-${slugifyKnowledgeTopic(topicLabel)}`,
      label: topicLabel,
      group: TOPIC_GROUP.knowledge,
      category: options.category,
      description:
        `${modules.length} ${options.noun} module${modules.length === 1 ? "" : "s"}` +
        ` · ${questionCount} question${questionCount === 1 ? "" : "s"}.`,
      modes: [
        {
          mode: options.mode,
          hint: `${modules.length} module${modules.length === 1 ? "" : "s"}`,
          run: (context) => {
            return runKnowledgeModuleMenu(
              context,
              `Pick a ${options.noun} module in ${topicLabel}`,
              demos,
              topicLabel,
            );
          },
        },
      ],
    };
  });
};

const buildKnowledgeRepositoryTopics = (
  repository: ContentRepository,
): Topic[] => {
  return [
    ...buildKnowledgeTopics<QuizModule>({
      modules: repository.quizModules,
      category: "Quiz",
      mode: LEARNING_MODE.quiz,
      noun: "quiz",
      buildDemos: buildQuizModuleDemos,
    }),
    ...buildKnowledgeTopics<AssessmentModule>({
      modules: repository.assessmentModules,
      category: "Assessment",
      mode: LEARNING_MODE.assessment,
      noun: "assessment",
      buildDemos: buildAssessmentModuleDemos,
    }),
  ];
};

const buildChallengeTopics = (manifests: ChallengeManifest[]): Topic[] => {
  // The new hierarchical menu groups challenges by manifest.category directly,
  // so the legacy "Browse all" aggregate sub-menu is no longer needed.
  const individual: Topic[] = manifests.map((manifest: ChallengeManifest) => {
    return {
      key: `challenge-${manifest.key}`,
      label: manifest.title,
      group: TOPIC_GROUP.challenges,
      category: labelChallengeCategory(manifest.category),
      description: `${manifest.tests.length} test cases · paste-only grading.`,
      modes: [
        {
          mode: LEARNING_MODE.challenge,
          run: async (context) => {
            const { runChallengeForManifest } =
              await import("@/app/flows/modes/challenge");
            return runChallengeForManifest(context, manifest);
          },
        },
      ],
    };
  });

  return individual;
};

/**
 * Humanize the kebab-case manifest category into a menu-friendly label.
 * Manifests stay as authored; this is a presentation-only mapping.
 */
const CHALLENGE_CATEGORY_LABEL: Record<string, string> = {
  "sliding-window": "Sliding Window",
  "two-pointers": "Two Pointers",
  "binary-search": "Binary Search",
  dp: "Dynamic Programming",
};

const labelChallengeCategory = (manifestCategory: string): string => {
  return CHALLENGE_CATEGORY_LABEL[manifestCategory] ?? manifestCategory;
};

export const buildAllTopics = (
  options: {
    catalog?: Catalog;
    repository?: ContentRepository;
    challengeManifests?: ChallengeManifest[];
    scoreboardSummary?: ScoreboardSummary;
    onCatalogTopicLoaded?: (event: CatalogTopicLoadEvent) => void;
  } = {},
): Topic[] => {
  const catalog = options.catalog ?? readCatalog();
  const repository = options.repository ?? loadContentRepository({ catalog });
  const challengeManifests =
    options.challengeManifests ?? loadAllChallengeManifests({ catalog });
  const measuredAlgorithms = [
    ...buildMeasuredComparisonTopics(catalog),
    ...topicsFromCatalog(
      catalog,
      [measuredAlgorithmTopicSource],
      options.onCatalogTopicLoaded,
    ),
  ];
  const practiceAlgorithms = topicsFromCatalog(
    catalog,
    [practiceAlgorithmTopicSource],
    options.onCatalogTopicLoaded,
  );
  const algorithms: Topic[] = [...measuredAlgorithms, ...practiceAlgorithms];

  const dataStructures = topicsFromCatalog(
    catalog,
    [dataStructureTopicSource],
    options.onCatalogTopicLoaded,
  );

  const patterns = topicsFromCatalog(
    catalog,
    [patternTopicSource],
    options.onCatalogTopicLoaded,
  );

  const knowledge = buildKnowledgeRepositoryTopics(repository);
  const scoreboardSummary =
    options.scoreboardSummary ??
    buildScoreboardSummary({
      state: createEmptyScoreboardState(),
      catalog: buildScoreboardCatalog({
        repository,
        challengeManifests,
        examPresets: EXAM_PRESETS,
      }),
    });
  const scoreboard = buildScoreboardTopics(scoreboardSummary);

  const challenges = buildChallengeTopics(challengeManifests);
  const exam = topicsFromCatalog(
    catalog,
    [examTopicSource],
    options.onCatalogTopicLoaded,
  );

  return [
    ...algorithms,
    ...dataStructures,
    ...patterns,
    ...knowledge,
    ...scoreboard,
    ...challenges,
    ...exam,
  ];
};

export const groupTopics = (topics: Topic[]): Map<string, Topic[]> => {
  const grouped = new Map<string, Topic[]>();
  for (const topic of topics) {
    const list = grouped.get(topic.group) ?? [];
    list.push(topic);
    grouped.set(topic.group, list);
  }
  return grouped;
};
