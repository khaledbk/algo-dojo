/**
 * MeasuredAlgorithmTopicSource
 * Builds source-backed benchmark topics directly from catalog metadata.
 */

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Catalog, CatalogCategory } from "@/app/catalog/catalogReader";
import { getAppDashboard } from "@/app/appDashboard";
import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  buildReadBody,
  buildSourceBackedLessonOptions,
  type ReadModeContent,
} from "@/app/flows/modes/read";
import { createCombinationDemo } from "@/app/flows/algorithms/combination";
import {
  createSearchComparisonDemo,
  createSortComparisonDemo,
} from "@/app/flows/algorithms/comparison";
import {
  buildComparisonDemoDetails,
  setPinnedBenchmarkReadMode,
} from "@/app/flows/algorithms/shared";
import { createSearchDemo } from "@/app/flows/algorithms/search";
import { createSortDemo } from "@/app/flows/algorithms/sort";
import { previewNumberMatrix } from "@/app/services/benchmarks/algorithmBenchmarks";
import {
  skipDiscoveryRecord,
  type MetadataRecord,
  type TopicSource,
} from "@/app/catalog/topicSource";
import type { Demo, DemoContext, DemoRunResult } from "@/app/types/demo";
import type {
  AlgorithmTechnique,
  CombinationAlgorithmDefinition,
  CombinationInputDefinition,
  ComplexityNotation,
  ComplexityOrder,
  SearchAlgorithmDefinition,
  SortAlgorithmDefinition,
} from "@/app/types/algorithms";
import {
  ALGORITHM_TOPIC_CATEGORY,
  LEARNING_MODE,
  TOPIC_GROUP,
  type Topic,
} from "@/app/types/topic";

type BenchmarkRepetitionMeta = {
  floor: number;
  scale: number;
};

type MeasuredComplexityMeta = {
  time: string;
  space: string;
  bestCase: ComplexityNotation;
  averageCase: ComplexityNotation;
  worstCase: ComplexityNotation;
  auxiliarySpace: ComplexityNotation;
  graphOrder: ComplexityOrder;
};

type MeasuredDefaultsMeta = {
  minInputSize: number;
  defaultMaxInputSize: number;
  maxInputSize: number;
  benchmarkRepetitions: BenchmarkRepetitionMeta;
};

type MeasuredBaseMeta = {
  mode: "measured";
  kind: "sort" | "search" | "combination";
  order?: number;
  description: string;
  learningNotes: string[];
  technique: AlgorithmTechnique;
  complexity: MeasuredComplexityMeta;
  defaults: MeasuredDefaultsMeta;
  tags?: string[];
};

type MeasuredSortMeta = MeasuredBaseMeta & {
  kind: "sort";
  isStable: boolean;
  isInPlace: boolean;
};

type MeasuredSearchMeta = MeasuredBaseMeta & {
  kind: "search";
  requiresSortedInput: boolean;
};

type MeasuredCombinationInputBuilder =
  | {
      kind: "sequence";
      start?: number;
    }
  | {
      kind: "candidates-target";
      start?: number;
      targetMultiplier: number;
    };

type MeasuredCombinationMeta = MeasuredBaseMeta & {
  kind: "combination";
  resultLabel: string;
  inputBuilder: MeasuredCombinationInputBuilder;
};

type MeasuredAlgorithmMeta =
  | MeasuredSortMeta
  | MeasuredSearchMeta
  | MeasuredCombinationMeta;

type MeasuredAlgorithmEnvelope = {
  key: string;
  category: string;
  label: string;
  module: string;
  entry?: string;
  prepare?: string | null;
  meta: MeasuredAlgorithmMeta;
};

const MEASURED_CATEGORY_LABEL: Record<string, string> = {
  sort: "Sort",
  search: "Search",
  combinations: "Combinations",
};

const SHARED_LEARNING_NOTES = [
  "Benchmark mode measures the implementation against its theoretical Big-O growth.",
  "Use the Challenges area when you want to submit your own implementation for grading.",
];

const COMPARE_ALL_CONFIG = {
  sort: {
    key: "compare-all-sorts",
    label: "Compare All Sort Algorithms",
    category: "Sort",
    defaultMaxLength: 250,
  },
  search: {
    key: "compare-all-searches",
    label: "Compare All Search Algorithms",
    category: "Search",
    defaultMaxLength: 2000,
  },
} as const;

const isObjectRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const ensureString = (
  value: unknown,
  source: string,
  field: string,
): string => {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value;
};

const ensureBoolean = (
  value: unknown,
  source: string,
  field: string,
): boolean => {
  if (typeof value !== "boolean") {
    throw new Error(`${source} is missing ${field}`);
  }

  return value;
};

const ensureStringArray = (
  value: unknown,
  source: string,
  field: string,
): string[] => {
  if (
    !Array.isArray(value) ||
    value.some((entry) => typeof entry !== "string")
  ) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value as string[];
};

const ensureInteger = (
  value: unknown,
  source: string,
  field: string,
): number => {
  if (!Number.isInteger(value)) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value as number;
};

const ensureMeasuredEnvelope = (
  envelope: MeasuredAlgorithmEnvelope,
  source: string,
): MeasuredAlgorithmEnvelope => {
  if (envelope.meta.mode !== "measured") {
    skipDiscoveryRecord(
      `${source} declares mode="${envelope.meta.mode}" — measuredAlgorithmTopicSource skips non-measured records`,
    );
  }

  const meta = envelope.meta;
  ensureString(meta.description, source, "meta.description");
  ensureString(meta.technique, source, "meta.technique");
  ensureStringArray(meta.learningNotes, source, "meta.learningNotes");

  const complexity = meta.complexity;
  if (!isObjectRecord(complexity)) {
    throw new Error(`${source} is missing meta.complexity`);
  }

  ensureString(complexity.bestCase, source, "meta.complexity.bestCase");
  ensureString(complexity.averageCase, source, "meta.complexity.averageCase");
  ensureString(complexity.worstCase, source, "meta.complexity.worstCase");
  ensureString(
    complexity.auxiliarySpace,
    source,
    "meta.complexity.auxiliarySpace",
  );
  ensureString(complexity.graphOrder, source, "meta.complexity.graphOrder");

  const defaults = meta.defaults;
  if (!isObjectRecord(defaults)) {
    throw new Error(`${source} is missing meta.defaults`);
  }

  ensureInteger(defaults.minInputSize, source, "meta.defaults.minInputSize");
  ensureInteger(
    defaults.defaultMaxInputSize,
    source,
    "meta.defaults.defaultMaxInputSize",
  );
  ensureInteger(defaults.maxInputSize, source, "meta.defaults.maxInputSize");

  const benchmarkRepetitions = defaults.benchmarkRepetitions;
  if (!isObjectRecord(benchmarkRepetitions)) {
    throw new Error(`${source} is missing meta.defaults.benchmarkRepetitions`);
  }

  ensureInteger(
    benchmarkRepetitions.floor,
    source,
    "meta.defaults.benchmarkRepetitions.floor",
  );
  ensureInteger(
    benchmarkRepetitions.scale,
    source,
    "meta.defaults.benchmarkRepetitions.scale",
  );

  if (meta.kind === "sort") {
    ensureBoolean(meta.isStable, source, "meta.isStable");
    ensureBoolean(meta.isInPlace, source, "meta.isInPlace");
  }

  if (meta.kind === "search") {
    ensureBoolean(meta.requiresSortedInput, source, "meta.requiresSortedInput");
  }

  if (meta.kind === "combination") {
    ensureString(meta.resultLabel, source, "meta.resultLabel");
    if (!isObjectRecord(meta.inputBuilder)) {
      throw new Error(`${source} is missing meta.inputBuilder`);
    }
    ensureString(meta.inputBuilder.kind, source, "meta.inputBuilder.kind");
  }

  return envelope;
};

const loadModuleRecord = async (
  modulePath: string,
): Promise<Record<string, unknown>> => {
  const absolute = resolve(process.cwd(), modulePath);
  return (await import(pathToFileURL(absolute).href)) as Record<
    string,
    unknown
  >;
};

const loadModuleFunction = async (
  modulePath: string,
  entry: string,
): Promise<(...args: unknown[]) => unknown> => {
  const mod = await loadModuleRecord(modulePath);
  const candidate = entry === "default" ? mod.default : mod[entry];
  if (typeof candidate !== "function") {
    throw new Error(`${modulePath} does not export a callable "${entry}"`);
  }

  return candidate as (...args: unknown[]) => unknown;
};

const buildBenchmarkRepetitions = (spec: BenchmarkRepetitionMeta) => {
  return (size: number): number => {
    return Math.max(spec.floor, Math.floor(spec.scale / size));
  };
};

const buildMeasuredBaseDefinition = (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
) => {
  const envelope = record.meta;
  return {
    key: record.key,
    label: record.label,
    description: envelope.meta.description,
    learningNotes: envelope.meta.learningNotes,
    technique: envelope.meta.technique,
    complexity: {
      bestCase: envelope.meta.complexity.bestCase,
      averageCase: envelope.meta.complexity.averageCase,
      worstCase: envelope.meta.complexity.worstCase,
      auxiliarySpace: envelope.meta.complexity.auxiliarySpace,
      graphOrder: envelope.meta.complexity.graphOrder,
    },
    minInputSize: envelope.meta.defaults.minInputSize,
    defaultMaxInputSize: envelope.meta.defaults.defaultMaxInputSize,
    maxInputSize: envelope.meta.defaults.maxInputSize,
    benchmarkRepetitions: buildBenchmarkRepetitions(
      envelope.meta.defaults.benchmarkRepetitions,
    ),
  };
};

const buildCombinationInput = (
  inputBuilder: MeasuredCombinationInputBuilder,
  execute: (...args: unknown[]) => unknown,
) => {
  return (size: number): CombinationInputDefinition => {
    if (inputBuilder.kind === "sequence") {
      const start = inputBuilder.start ?? 1;
      const values = Array.from({ length: size }, (_, index) => start + index);
      return {
        inputSummary: `values=${values.join(", ")}`,
        execute: () => execute(values) as number[][],
      };
    }

    const start = inputBuilder.start ?? 2;
    const candidates = Array.from(
      { length: size },
      (_, index) => start + index,
    );
    const target = size * inputBuilder.targetMultiplier;
    return {
      inputSummary: `candidates=${candidates.join(", ")} | target=${target}`,
      execute: () => execute(candidates, target) as number[][],
    };
  };
};

const buildSortDefinition = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<SortAlgorithmDefinition> => {
  const envelope = record.meta;
  if (envelope.meta.kind !== "sort") {
    throw new Error(
      `${record.source} is category "${record.category}" but does not declare meta.kind="sort"`,
    );
  }

  const entry = envelope.entry ?? "default";
  const run = await loadModuleFunction(envelope.module, entry);

  return {
    ...buildMeasuredBaseDefinition(record),
    isStable: envelope.meta.isStable,
    isInPlace: envelope.meta.isInPlace,
    run: (values) => run(values) as number[],
  };
};

const buildSearchDefinition = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<SearchAlgorithmDefinition> => {
  const envelope = record.meta;
  if (envelope.meta.kind !== "search") {
    throw new Error(
      `${record.source} is category "${record.category}" but does not declare meta.kind="search"`,
    );
  }

  const entry = envelope.entry ?? "default";
  const run = await loadModuleFunction(envelope.module, entry);

  return {
    ...buildMeasuredBaseDefinition(record),
    requiresSortedInput: envelope.meta.requiresSortedInput,
    run: (values, target) => run(values, target) as number,
  };
};

const buildCombinationDefinition = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<CombinationAlgorithmDefinition> => {
  const envelope = record.meta;
  if (envelope.meta.kind !== "combination") {
    throw new Error(
      `${record.source} is category "${record.category}" but does not declare meta.kind="combination"`,
    );
  }

  const entry = envelope.entry ?? "default";
  const run = await loadModuleFunction(envelope.module, entry);

  return {
    ...buildMeasuredBaseDefinition(record),
    resultLabel: envelope.meta.resultLabel,
    createInput: buildCombinationInput(envelope.meta.inputBuilder, run),
    previewOutput: previewNumberMatrix,
  };
};

const buildMeasuredDemo = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<Demo> => {
  const envelope = record.meta;

  if (envelope.meta.kind === "sort") {
    const algorithm = await buildSortDefinition(record);
    return createSortDemo(algorithm);
  }

  if (envelope.meta.kind === "search") {
    const algorithm = await buildSearchDefinition(record);
    return createSearchDemo(algorithm);
  }

  const algorithm = await buildCombinationDefinition(record);
  return createCombinationDemo(algorithm);
};

const buildMergedBenchmarkLessonBody = (readBody: string[]): string[] => {
  const lines = [...readBody];
  lines.push("");
  lines.push("── Benchmark ──");
  lines.push(
    "Benchmark input is below. Use Up/Down to scroll this section while typing.",
  );
  lines.push(
    "Press Enter to submit the current value. Ctrl-B goes back. Esc quits.",
  );
  return lines;
};

const runSourceBackedBenchmarkDemo = async (
  context: DemoContext,
  demo: Demo,
  readContent: ReadModeContent,
): Promise<DemoRunResult | void> => {
  const dashboard = getAppDashboard();
  if (dashboard === undefined || !dashboard.available) {
    return demo.run(context);
  }

  const readBody = await buildReadBody(readContent, {
    includeContinueHint: false,
  });
  const lessonBody = buildMergedBenchmarkLessonBody(readBody);
  const detailLines = (
    Array.isArray(demo.details) ? demo.details : [demo.details]
  ).filter((line): line is string => Boolean(line && line.trim().length > 0));
  const stageLabel = detailLines[0] ?? "Source-backed benchmark details.";
  const detailRows: Array<[string, string]> = [["Mode", "Benchmark"]];

  for (const line of detailLines.slice(1)) {
    const segments = line
      .split("·")
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);

    for (const segment of segments) {
      const separatorIndex = segment.indexOf(":");
      if (separatorIndex > 0) {
        detailRows.push([
          segment.slice(0, separatorIndex).trim(),
          segment.slice(separatorIndex + 1).trim(),
        ]);
        continue;
      }

      detailRows.push([`Note ${detailRows.length}`, segment]);
    }
  }

  const restoreReadPane = (): void => {
    dashboard.setSideMetrics({
      title: `Benchmark · ${demo.label}`,
      stageLabel,
      rows: detailRows,
    });
    dashboard.setAuxiliaryPanel(null);
    dashboard.showLesson(
      readContent.title,
      lessonBody,
      buildSourceBackedLessonOptions({ followConsole: true }),
    );
  };

  const promptForSelection: DemoContext["promptForSelection"] = async (
    title,
    options,
    navigation,
  ) => {
    restoreReadPane();
    const selection = await context.promptForSelection(
      title,
      options,
      navigation,
    );

    if (selection !== "back") {
      restoreReadPane();
    }

    return selection;
  };

  const mergedContext: DemoContext = {
    ...context,
    promptForSelection,
    askQuestion: async (question, options) => {
      restoreReadPane();
      const answer = await context.askQuestion(question, {
        ...options,
        preserveMainText: true,
        scrollMainTextWithArrows: true,
        inputLabel: options?.inputLabel ?? "Benchmark input",
      });

      if (!context.isBackCommand(answer)) {
        restoreReadPane();
      }

      return answer;
    },
  };

  restoreReadPane();
  setPinnedBenchmarkReadMode(true);

  try {
    return await demo.run(mergedContext);
  } finally {
    setPinnedBenchmarkReadMode(false);
  }
};

const categoryLabelFor = (category: string): string => {
  return MEASURED_CATEGORY_LABEL[category] ?? category;
};

const toMeasuredRecord = (
  category: string,
  item: CatalogCategory["items"][number],
): MetadataRecord<MeasuredAlgorithmEnvelope> => {
  return {
    source: item.source,
    category,
    key: item.key,
    label: item.label,
    modulePath: item.modulePath,
    meta: item.meta as MeasuredAlgorithmEnvelope,
  };
};

const buildComparisonTopic = (options: {
  key: string;
  label: string;
  category: string;
  description: string;
  createDemo: () => Promise<Demo>;
}): Topic => {
  return {
    key: options.key,
    label: options.label,
    group: TOPIC_GROUP.algorithms,
    algorithmCategory: ALGORITHM_TOPIC_CATEGORY.measured,
    category: options.category,
    description: options.description,
    modes: [
      {
        mode: LEARNING_MODE.benchmark,
        run: async (context) => {
          const demo = await options.createDemo();
          return demo.run(context);
        },
      },
    ],
  };
};

export const measuredAlgorithmTopicSource: TopicSource<MeasuredAlgorithmEnvelope> =
  {
    section: "measured",
    metadataRoot: "metadata/algorithms",
    metadataGlob: "**/*.json",

    validate(raw, source) {
      const envelope = validateAgainst<MeasuredAlgorithmEnvelope>(
        "algorithm",
        raw,
        source,
      );
      return ensureMeasuredEnvelope(envelope, source);
    },

    async resolveEntry(record: MetadataRecord<MeasuredAlgorithmEnvelope>) {
      await assertExports(record.meta.module, [
        record.meta.entry ?? "default",
        record.meta.prepare ?? null,
      ]);
    },

    toTopic(record: MetadataRecord<MeasuredAlgorithmEnvelope>): Topic {
      const envelope = record.meta;
      return {
        key: record.key,
        label: record.label,
        group: TOPIC_GROUP.algorithms,
        algorithmCategory: ALGORITHM_TOPIC_CATEGORY.measured,
        category: categoryLabelFor(record.category),
        description: envelope.meta.description,
        modes: [
          {
            mode: LEARNING_MODE.benchmark,
            hint: "Source · benchmark · notes",
            run: async (context) => {
              const demo = await buildMeasuredDemo(record);
              return runSourceBackedBenchmarkDemo(context, demo, {
                title: `Read · ${record.label}`,
                intro: Array.isArray(demo.details)
                  ? demo.details
                  : [demo.details ?? ""],
                sourcePaths: [envelope.module],
                learningNotes: SHARED_LEARNING_NOTES,
              });
            },
          },
        ],
      };
    },
  };

export const buildMeasuredComparisonTopics = (catalog: Catalog): Topic[] => {
  const measuredSection = catalog.sections.find(
    (section) => section.section === "measured",
  );
  if (measuredSection === undefined) {
    return [];
  }

  const sortRecords = measuredSection.categories
    .find((category) => category.category === "sort")
    ?.items.map((item) => toMeasuredRecord("sort", item));
  const searchRecords = measuredSection.categories
    .find((category) => category.category === "search")
    ?.items.map((item) => toMeasuredRecord("search", item));

  const topics: Topic[] = [];

  if ((sortRecords?.length ?? 0) > 1) {
    topics.push(
      buildComparisonTopic({
        key: COMPARE_ALL_CONFIG.sort.key,
        label: COMPARE_ALL_CONFIG.sort.label,
        category: COMPARE_ALL_CONFIG.sort.category,
        description: buildComparisonDemoDetails({
          categoryLabel: "sort",
          algorithmCount: sortRecords?.length ?? 0,
          defaultMaxLength: COMPARE_ALL_CONFIG.sort.defaultMaxLength,
          extraNote:
            "All algorithms run against the same random input sizes so the chart emphasizes curve shape differences.",
        }).join(" "),
        createDemo: async () => {
          const definitions = await Promise.all(
            sortRecords!.map(buildSortDefinition),
          );
          return createSortComparisonDemo(
            COMPARE_ALL_CONFIG.sort.label,
            definitions,
            COMPARE_ALL_CONFIG.sort.defaultMaxLength,
          );
        },
      }),
    );
  }

  if ((searchRecords?.length ?? 0) > 1) {
    topics.push(
      buildComparisonTopic({
        key: COMPARE_ALL_CONFIG.search.key,
        label: COMPARE_ALL_CONFIG.search.label,
        category: COMPARE_ALL_CONFIG.search.category,
        description: buildComparisonDemoDetails({
          categoryLabel: "search",
          algorithmCount: searchRecords?.length ?? 0,
          defaultMaxLength: COMPARE_ALL_CONFIG.search.defaultMaxLength,
          extraNote:
            "Choose present or missing targets first, then compare the resulting curves on the same sorted inputs.",
        }).join(" "),
        createDemo: async () => {
          const definitions = await Promise.all(
            searchRecords!.map(buildSearchDefinition),
          );

          return createSearchComparisonDemo(
            COMPARE_ALL_CONFIG.search.label,
            definitions,
            COMPARE_ALL_CONFIG.search.defaultMaxLength,
          );
        },
      }),
    );
  }

  return topics;
};
