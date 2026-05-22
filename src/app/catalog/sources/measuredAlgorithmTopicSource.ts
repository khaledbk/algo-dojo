/**
 * MeasuredAlgorithmTopicSource
 * Builds source-backed benchmark topics directly from catalog metadata.
 */

import type { Catalog } from "@/app/catalog/catalogReader";
import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  buildComparisonTopic,
  buildMeasuredDemo,
  buildSearchDefinition,
  buildSortDefinition,
  toMeasuredRecord,
} from "@/app/catalog/sources/measuredAlgorithmDefinitions";
import type { MeasuredAlgorithmEnvelope } from "@/app/catalog/sources/measuredAlgorithmTypes";
import {
  ensureInteger,
  ensureString,
  ensureStringArray,
  isObjectRecord,
  runSourceBackedBenchmarkDemo,
} from "@/app/catalog/sources/sourceBackedBenchmark";
import {
  createSearchComparisonDemo,
  createSortComparisonDemo,
} from "@/app/flows/algorithms/comparison";
import { buildComparisonDemoDetails } from "@/app/flows/algorithms/shared";
import {
  skipDiscoveryRecord,
  type MetadataRecord,
  type TopicSource,
} from "@/app/catalog/topicSource";
import {
  ALGORITHM_TOPIC_CATEGORY,
  LEARNING_MODE,
  TOPIC_GROUP,
  type Topic,
} from "@/app/types/topic";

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

const categoryLabelFor = (category: string): string => {
  return MEASURED_CATEGORY_LABEL[category] ?? category;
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
      return {
        key: record.key,
        label: record.label,
        group: TOPIC_GROUP.algorithms,
        algorithmCategory: ALGORITHM_TOPIC_CATEGORY.measured,
        category: categoryLabelFor(record.category),
        description: record.meta.meta.description,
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
                sourcePaths: [record.meta.module],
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
          return createSortComparisonDemo(
            COMPARE_ALL_CONFIG.sort.label,
            await Promise.all(sortRecords!.map(buildSortDefinition)),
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
          return createSearchComparisonDemo(
            COMPARE_ALL_CONFIG.search.label,
            await Promise.all(searchRecords!.map(buildSearchDefinition)),
            COMPARE_ALL_CONFIG.search.defaultMaxLength,
          );
        },
      }),
    );
  }

  return topics;
};
