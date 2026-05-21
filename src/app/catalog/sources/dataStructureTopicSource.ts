/**
 * DataStructureTopicSource
 * Builds source-backed benchmark topics directly from catalog metadata.
 */

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getAppDashboard } from "@/app/appDashboard";
import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  buildReadBody,
  buildSourceBackedLessonOptions,
  type ReadModeContent,
} from "@/app/flows/modes/read";
import { createDataStructureDemo } from "@/app/flows/algorithms/dataStructure";
import { setPinnedBenchmarkReadMode } from "@/app/flows/algorithms/shared";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";
import type {
  AlgorithmTechnique,
  ComplexityNotation,
  ComplexityOrder,
  DataStructureAlgorithmDefinition,
  DataStructureExample,
} from "@/app/types/algorithms";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";
import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";

type BenchmarkRepetitionMeta = {
  floor: number;
  scale: number;
};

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
    inputSizeLabel: envelope.meta.inputSizeLabel,
    createExample: (size) => prepare(size) as DataStructureExample,
    benchmark: (size) => {
      benchmark(size);
    },
  };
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
  demo: ReturnType<typeof createDataStructureDemo>,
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
    askQuestion: async (
      question: string,
      options?: Parameters<typeof context.askQuestion>[1],
    ) => {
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
