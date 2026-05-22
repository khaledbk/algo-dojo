import type { CatalogCategory } from "@/app/catalog/catalogReader";
import {
  buildSourceBackedDefinitionBase,
  loadModuleFunction,
} from "@/app/catalog/sources/sourceBackedBenchmark";
import { createCombinationDemo } from "@/app/flows/algorithms/combination";
import { createSearchDemo } from "@/app/flows/algorithms/search";
import { createSortDemo } from "@/app/flows/algorithms/sort";
import { previewNumberMatrix } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { MetadataRecord } from "@/app/catalog/topicSource";
import type { Demo } from "@/app/types/demo";
import type {
  CombinationAlgorithmDefinition,
  CombinationInputDefinition,
  SearchAlgorithmDefinition,
  SortAlgorithmDefinition,
} from "@/app/types/algorithms";
import {
  ALGORITHM_TOPIC_CATEGORY,
  LEARNING_MODE,
  TOPIC_GROUP,
  type Topic,
} from "@/app/types/topic";
import type {
  MeasuredAlgorithmEnvelope,
  MeasuredCombinationInputBuilder,
} from "@/app/catalog/sources/measuredAlgorithmTypes";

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

export const buildSortDefinition = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<SortAlgorithmDefinition> => {
  const envelope = record.meta;
  if (envelope.meta.kind !== "sort") {
    throw new Error(
      `${record.source} is category "${record.category}" but does not declare meta.kind="sort"`,
    );
  }

  const run = await loadModuleFunction(
    envelope.module,
    envelope.entry ?? "default",
  );

  return {
    ...buildSourceBackedDefinitionBase(record),
    isStable: envelope.meta.isStable,
    isInPlace: envelope.meta.isInPlace,
    run: (values) => run(values) as number[],
  };
};

export const buildSearchDefinition = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<SearchAlgorithmDefinition> => {
  const envelope = record.meta;
  if (envelope.meta.kind !== "search") {
    throw new Error(
      `${record.source} is category "${record.category}" but does not declare meta.kind="search"`,
    );
  }

  const run = await loadModuleFunction(
    envelope.module,
    envelope.entry ?? "default",
  );

  return {
    ...buildSourceBackedDefinitionBase(record),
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

  const run = await loadModuleFunction(
    envelope.module,
    envelope.entry ?? "default",
  );

  return {
    ...buildSourceBackedDefinitionBase(record),
    resultLabel: envelope.meta.resultLabel,
    createInput: buildCombinationInput(envelope.meta.inputBuilder, run),
    previewOutput: previewNumberMatrix,
  };
};

export const buildMeasuredDemo = async (
  record: MetadataRecord<MeasuredAlgorithmEnvelope>,
): Promise<Demo> => {
  if (record.meta.meta.kind === "sort") {
    return createSortDemo(await buildSortDefinition(record));
  }

  if (record.meta.meta.kind === "search") {
    return createSearchDemo(await buildSearchDefinition(record));
  }

  return createCombinationDemo(await buildCombinationDefinition(record));
};

export const toMeasuredRecord = (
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

export const buildComparisonTopic = (options: {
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
