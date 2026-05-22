/**
 * DataStructureTopicSource
 * Builds source-backed benchmark topics directly from catalog metadata.
 */

import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  buildBenchmarkRepetitions,
  buildSourceBackedDefinitionBase,
  ensureInteger,
  ensureString,
  ensureStringArray,
  isObjectRecord,
  loadModuleFunction,
  runSourceBackedBenchmarkDemo,
  type BenchmarkRepetitionMeta,
} from "@/app/catalog/sources/sourceBackedBenchmark";
import { createDataStructureDemo } from "@/app/flows/algorithms/dataStructure";
import type {
  AlgorithmTechnique,
  ComplexityNotation,
  ComplexityOrder,
  DataStructureAlgorithmDefinition,
  DataStructureExample,
} from "@/app/types/algorithms";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";
import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";

type DataStructureComplexityMeta = {
  time: string;
  space: string;
  bestCase: ComplexityNotation;
  averageCase: ComplexityNotation;
  worstCase: ComplexityNotation;
  auxiliarySpace: ComplexityNotation;
  graphOrder: ComplexityOrder;
};

type DataStructureDefaultsMeta = {
  minInputSize: number;
  defaultMaxInputSize: number;
  maxInputSize: number;
  benchmarkRepetitions: BenchmarkRepetitionMeta;
};

type DataStructureMeta = {
  order?: number;
  description: string;
  learningNotes: string[];
  technique: AlgorithmTechnique;
  complexity: DataStructureComplexityMeta;
  inputSizeLabel: string;
  defaults: DataStructureDefaultsMeta;
  tags?: string[];
};

type DataStructureEnvelope = {
  key: string;
  category: string;
  label: string;
  module: string;
  entry?: string;
  prepare?: string | null;
  meta: DataStructureMeta;
};

const DATA_STRUCTURE_CATEGORY_LABEL: Record<string, string> = {
  stacks: "Stacks",
  queues: "Queues",
  "linked-lists": "Linked Lists",
  trees: "Trees",
  graphs: "Graphs",
};

const SHARED_LEARNING_NOTES = [
  "Benchmark mode measures the implementation against its theoretical Big-O growth.",
  "Use the workbench to connect the benchmark curve with the structure's observable behavior.",
];

const ensureDataStructureEnvelope = (
  envelope: DataStructureEnvelope,
  source: string,
): DataStructureEnvelope => {
  const meta = envelope.meta;
  ensureString(meta.description, source, "meta.description");
  ensureString(meta.technique, source, "meta.technique");
  ensureStringArray(meta.learningNotes, source, "meta.learningNotes");
  ensureString(meta.inputSizeLabel, source, "meta.inputSizeLabel");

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

  if (envelope.prepare === undefined || envelope.prepare === null) {
    throw new Error(`${source} is missing prepare export name`);
  }

  return envelope;
};

const buildDataStructureDefinition = async (
  record: MetadataRecord<DataStructureEnvelope>,
): Promise<DataStructureAlgorithmDefinition> => {
  const envelope = record.meta;
  const benchmark = await loadModuleFunction(
    envelope.module,
    envelope.entry ?? "default",
  );
  const prepare = await loadModuleFunction(envelope.module, envelope.prepare!);

  return {
    ...buildSourceBackedDefinitionBase(record),
    benchmarkRepetitions: buildBenchmarkRepetitions(
      envelope.meta.defaults.benchmarkRepetitions,
    ),
    inputSizeLabel: envelope.meta.inputSizeLabel,
    createExample: (size) => prepare(size) as DataStructureExample,
    benchmark: (size) => {
      benchmark(size);
    },
  };
};

const categoryLabelFor = (category: string): string => {
  return DATA_STRUCTURE_CATEGORY_LABEL[category] ?? category;
};

export const dataStructureTopicSource: TopicSource<DataStructureEnvelope> = {
  section: "data-structures",
  metadataRoot: "metadata/data-structures",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    const envelope = validateAgainst<DataStructureEnvelope>(
      "data-structure",
      raw,
      source,
    );
    return ensureDataStructureEnvelope(envelope, source);
  },

  async resolveEntry(record: MetadataRecord<DataStructureEnvelope>) {
    await assertExports(record.meta.module, [
      record.meta.entry ?? "default",
      record.meta.prepare ?? null,
    ]);
  },

  toTopic(record: MetadataRecord<DataStructureEnvelope>): Topic {
    return {
      key: record.key,
      label: record.label,
      group: TOPIC_GROUP.dataStructures,
      category: categoryLabelFor(record.category),
      description: record.meta.meta.description,
      modes: [
        {
          mode: LEARNING_MODE.benchmark,
          hint: "Source · benchmark · notes",
          run: async (context) => {
            const definition = await buildDataStructureDefinition(record);
            const demo = createDataStructureDemo(definition);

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
