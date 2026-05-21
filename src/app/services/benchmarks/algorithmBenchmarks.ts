import { graphPalette } from "@/utils/terminalTheme";
import {
  getBenchmarkSamplePointLimit,
  BENCHMARK_COMPARISON_CHARS,
  BENCHMARK_PREVIEW_LIMITS,
} from "@/app/constants/benchmarks";
import type {
  BenchmarkPoint,
  CombinationAlgorithmDefinition,
  DataStructureAlgorithmDefinition,
  ComparisonDefinition,
  SearchAlgorithmDefinition,
  SearchTargetMode,
  SortAlgorithmDefinition,
} from "@/app/types/algorithms";

export const generateRandomArray = (length: number): number[] => {
  return Array.from({ length }, () => Math.floor(Math.random() * length * 10));
};

export const generateSortedUniqueArray = (length: number): number[] => {
  const values = new Set<number>();

  while (values.size < length) {
    values.add(Math.floor(Math.random() * length * 12));
  }

  return Array.from(values).sort((left, right) => left - right);
};

export const benchmarkSort = (
  algorithm: SortAlgorithmDefinition,
  maxLength: number,
): BenchmarkPoint[] => {
  const sizes = buildSampleSizes(maxLength, algorithm.minInputSize);

  return sizes.map((size) => {
    const input = generateRandomArray(size);
    const repetitions = algorithm.benchmarkRepetitions(size);

    const elapsedMs = measureAverageMilliseconds(() => {
      algorithm.run([...input]);
    }, repetitions);

    return { size, elapsedMs };
  });
};

export const benchmarkSearch = (
  algorithm: SearchAlgorithmDefinition,
  maxLength: number,
  targetMode: SearchTargetMode,
): BenchmarkPoint[] => {
  const sizes = buildSampleSizes(maxLength, algorithm.minInputSize);

  return sizes.map((size) => {
    const input = generateSortedUniqueArray(size);
    const target = pickSearchTarget(input, targetMode);
    const repetitions = algorithm.benchmarkRepetitions(size);

    const elapsedMs = measureAverageMilliseconds(() => {
      algorithm.run(input, target);
    }, repetitions);

    return { size, elapsedMs };
  });
};

export const benchmarkCombination = (
  algorithm: CombinationAlgorithmDefinition,
  maxLength: number,
): BenchmarkPoint[] => {
  const sizes = buildSampleSizes(maxLength, algorithm.minInputSize);

  return sizes.map((size) => {
    const input = algorithm.createInput(size);
    const repetitions = algorithm.benchmarkRepetitions(size);

    const elapsedMs = measureAverageMilliseconds(() => {
      input.execute();
    }, repetitions);

    return { size, elapsedMs };
  });
};

export const benchmarkDataStructure = (
  algorithm: DataStructureAlgorithmDefinition,
  maxLength: number,
): BenchmarkPoint[] => {
  const sizes = buildSampleSizes(maxLength, algorithm.minInputSize);

  return sizes.map((size) => {
    const repetitions = algorithm.benchmarkRepetitions(size);

    const elapsedMs = measureAverageMilliseconds(() => {
      algorithm.benchmark(size);
    }, repetitions);

    return { size, elapsedMs };
  });
};

export const benchmarkSortComparison = (
  algorithms: SortAlgorithmDefinition[],
  maxLength: number,
): ComparisonDefinition[] => {
  const minInputSize = Math.max(
    ...algorithms.map((algorithm) => algorithm.minInputSize),
  );
  const sizes = buildSampleSizes(maxLength, minInputSize);
  const sharedInputs = new Map<number, number[]>();

  for (const size of sizes) {
    sharedInputs.set(size, generateRandomArray(size));
  }

  return algorithms.map((algorithm, index) => {
    return {
      label: algorithm.label,
      graphOrder: algorithm.complexity.graphOrder,
      char: BENCHMARK_COMPARISON_CHARS[
        index % BENCHMARK_COMPARISON_CHARS.length
      ],
      style: graphPalette[index % graphPalette.length],
      points: sizes.map((size) => {
        const input = sharedInputs.get(size) ?? [];
        const repetitions = algorithm.benchmarkRepetitions(size);
        const elapsedMs = measureAverageMilliseconds(() => {
          algorithm.run([...input]);
        }, repetitions);

        return { size, elapsedMs };
      }),
    };
  });
};

export const benchmarkSearchComparison = (
  algorithms: SearchAlgorithmDefinition[],
  maxLength: number,
  targetMode: SearchTargetMode,
): ComparisonDefinition[] => {
  const minInputSize = Math.max(
    ...algorithms.map((algorithm) => algorithm.minInputSize),
  );
  const sizes = buildSampleSizes(maxLength, minInputSize);
  const sharedInputs = new Map<number, number[]>();

  for (const size of sizes) {
    sharedInputs.set(size, generateSortedUniqueArray(size));
  }

  return algorithms.map((algorithm, index) => {
    return {
      label: algorithm.label,
      graphOrder: algorithm.complexity.graphOrder,
      char: BENCHMARK_COMPARISON_CHARS[
        index % BENCHMARK_COMPARISON_CHARS.length
      ],
      style: graphPalette[index % graphPalette.length],
      points: sizes.map((size) => {
        const input = sharedInputs.get(size) ?? [];
        const target = pickSearchTarget(input, targetMode);
        const repetitions = algorithm.benchmarkRepetitions(size);
        const elapsedMs = measureAverageMilliseconds(() => {
          algorithm.run(input, target);
        }, repetitions);

        return { size, elapsedMs };
      }),
    };
  });
};

export const pickSearchTarget = (
  values: number[],
  mode: SearchTargetMode,
): number => {
  if (mode === "missing") {
    return values[values.length - 1] + 1;
  }

  return values[values.length - 1];
};

export const previewArray = (
  values: number[],
  limit: number = BENCHMARK_PREVIEW_LIMITS.array,
): string => {
  if (values.length <= limit) {
    return `[${values.join(", ")}]`;
  }

  const headSize = Math.ceil(limit / 2);
  const tailSize = Math.floor(limit / 2);
  const head = values.slice(0, headSize).join(", ");
  const tail = values.slice(values.length - tailSize).join(", ");

  return `[${head}, ..., ${tail}] (length=${values.length})`;
};

export const previewNumberMatrix = (values: number[][]): string => {
  if (values.length === 0) {
    return "[]";
  }

  const preview = values
    .slice(0, BENCHMARK_PREVIEW_LIMITS.matrixRows)
    .map((value) => previewArray(value, 8));

  if (values.length <= BENCHMARK_PREVIEW_LIMITS.matrixRows) {
    return preview.join(" | ");
  }

  return `${preview.join(" | ")} ... (${values.length} total)`;
};

export const buildSampleSizes = (
  maxSize: number,
  minSize: number,
  sampleLimit: number = getBenchmarkSamplePointLimit(),
): number[] => {
  if (maxSize <= minSize) {
    return [maxSize];
  }

  const sampleCount = Math.max(2, Math.min(sampleLimit, maxSize - minSize + 1));
  const interiorPointCount = Math.max(0, sampleCount - 2);
  const sizes = new Set<number>();

  sizes.add(minSize);
  sizes.add(maxSize);

  for (let index = 1; index <= interiorPointCount; index += 1) {
    const ratio = index / (interiorPointCount + 1);
    const size = Math.round(minSize + (maxSize - minSize) * ratio);
    sizes.add(size);
  }

  return Array.from(sizes).sort((left, right) => left - right);
};

const measureAverageMilliseconds = (
  run: () => void,
  repetitions: number,
): number => {
  const startedAt = process.hrtime.bigint();

  for (let repetition = 0; repetition < repetitions; repetition += 1) {
    run();
  }

  const finishedAt = process.hrtime.bigint();
  const elapsedMilliseconds = Number(finishedAt - startedAt) / 1_000_000;

  return elapsedMilliseconds / repetitions;
};
