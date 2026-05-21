import type { DemoContext, DemoRunResult } from "@/app/types/demo";

/**
 * The unit of study in the playground. A user picks a topic, then picks a
 * Learning Mode (the lens through which they want to engage with that topic).
 * Each (topic, mode) pair resolves to a runnable adapter.
 *
 *
 */
export const LEARNING_MODE = {
  read: "read",
  run: "run",
  trace: "trace",
  benchmark: "benchmark",
  quiz: "quiz",
  assessment: "assessment",
  challenge: "challenge",
  exam: "exam",
  scoreboard: "scoreboard",
} as const;

export type LearningMode = (typeof LEARNING_MODE)[keyof typeof LEARNING_MODE];

export const LEARNING_MODE_LABEL: Record<LearningMode, string> = {
  read: "Read",
  run: "Run",
  trace: "Trace",
  benchmark: "Benchmark",
  quiz: "Quiz",
  assessment: "Assessment",
  challenge: "Challenge",
  exam: "Exam",
  scoreboard: "Scoreboard",
};

export const LEARNING_MODE_DESCRIPTION: Record<LearningMode, string> = {
  read: "Read the source code, learning notes, and complexity profile.",
  run: "Run the algorithm or example with a live input.",
  trace: "Step through the algorithm one operation at a time.",
  benchmark: "Measure runtime against the theoretical Big-O curve.",
  quiz: "Multiple-choice questions with auto-grading.",
  assessment: "Open-answer questions with AI-graded rubric coverage.",
  challenge:
    "Paste a candidate solution; the AI grades it against tests and a reference.",
  exam: "Timed mixed exam composed from quiz, assessment, and challenge items.",
  scoreboard:
    "Inspect encrypted local run history, completion coverage, and high scores.",
};

export const ALGORITHM_TOPIC_CATEGORY = {
  practice: "practice",
  measured: "measured",
} as const;

export type AlgorithmTopicCategory =
  (typeof ALGORITHM_TOPIC_CATEGORY)[keyof typeof ALGORITHM_TOPIC_CATEGORY];

export const ALGORITHM_TOPIC_CATEGORY_LABEL: Record<
  AlgorithmTopicCategory,
  string
> = {
  practice: "Practice",
  measured: "Measure",
};

export const ALGORITHM_TOPIC_CATEGORY_PREVIEW: Record<
  AlgorithmTopicCategory,
  string[]
> = {
  practice: [
    "Runnable algorithm lessons and helper templates.",
    "Pick a category, then a topic. Callable topics open one merged read-plus-run screen; templates can stay read-only.",
  ],
  measured: [
    "Benchmark-focused algorithm lessons and compare-all demos.",
    "Pick a category, then a topic. Topics open the benchmark cockpit directly from the combined read-plus-benchmark screen.",
  ],
};

export type ModeAdapter = {
  mode: LearningMode;
  /** Optional one-line hint shown in the mode picker. */
  hint?: string;
  run: (context: DemoContext) => Promise<DemoRunResult | void>;
};

/**
 * The top-level groups in the root playground menu.
 */
export const TOPIC_GROUP = {
  algorithms: "algorithms",
  dataStructures: "data-structures",
  patterns: "patterns",
  knowledge: "knowledge",
  scoreboard: "scoreboard",
  challenges: "challenges",
  exam: "exam",
} as const;

export type TopicGroup = (typeof TOPIC_GROUP)[keyof typeof TOPIC_GROUP];

export const TOPIC_GROUP_LABEL: Record<TopicGroup, string> = {
  algorithms: "Algorithms",
  "data-structures": "Data Structures",
  patterns: "Design Patterns",
  knowledge: "Knowledge Modules",
  scoreboard: "Scoreboard",
  challenges: "Code Challenges",
  exam: "Exam Mode",
};

export const TOPIC_GROUP_PREVIEW: Record<TopicGroup, string[]> = {
  algorithms: [
    "Sort, search, combinations, strings, sliding window, two-pointers, DP.",
    "Choose Practice or Measure first. Practice topics open read-plus-run when they expose typed inputs; Measure topics open the benchmark cockpit.",
  ],
  "data-structures": [
    "Stacks, queues, linked lists, trees, graphs.",
    "Pick a category, then pick a topic. Data structures auto-launch one combined read-plus-benchmark screen.",
  ],
  patterns: [
    "Gang-of-Four design patterns with runnable examples.",
    "Pick a pattern to open one merged read-plus-run screen.",
    "The source stays on the left; the worked run example appears on the right.",
  ],
  knowledge: [
    "Quiz (QCM) and Assessment (open-answer) modules grouped by domain.",
    "Use Quiz mode for fast recall, Assessment mode for deeper rubric coverage.",
  ],
  scoreboard: [
    "Encrypted local run history for Quiz, Assessment, Challenges, and Exams.",
    "Inspect highs, partial runs, topic coverage, and latest run breakdowns.",
  ],
  challenges: [
    "Lift a problem from the high-frequency problem-solving pool.",
    "Paste your solution — the AI grades it against the rubric and tests.",
  ],
  exam: [
    "Timed mixed exam: composed from QCM + Assessment + Challenge items.",
    "Get a single 0–100 score with per-topic breakdown.",
  ],
};

/**
 * A Topic is a subject of study. It exposes one or more Learning Modes.
 * The shell asks: "Which topic?" → "Which mode?" → invokes the adapter.
 */
export type Topic = {
  key: string;
  label: string;
  group: TopicGroup;
  /** Algorithms-only study track used for the extra Practice/Measure menu split. */
  algorithmCategory?: AlgorithmTopicCategory;
  /** Short subgroup label, e.g. "Sort", "Search", "Strings", "Architecture". */
  category?: string;
  description: string;
  /** Optional summary rows for the right-side details pane. */
  detailsRows?: Array<[string, string]>;
  /** Available modes for this topic. Order = display order in the mode picker. */
  modes: ModeAdapter[];
  /** Optional hint shown next to the topic name in the topic picker. */
  hint?: string;
};
