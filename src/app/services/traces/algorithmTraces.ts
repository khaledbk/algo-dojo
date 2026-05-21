import { binarySearch } from "@/algorithms/search/binary";
import { exponentialSearch } from "@/algorithms/search/exponential";
import { jumpSearch } from "@/algorithms/search/jump";
import { linearSearch } from "@/algorithms/search/linear";
import { bubbleSort } from "@/algorithms/sort/bubble";
import { heapSort } from "@/algorithms/sort/heap";
import { insertionSort } from "@/algorithms/sort/insertion";
import { mergeSort } from "@/algorithms/sort/merge";
import { quickSort } from "@/algorithms/sort/quick";
import { selectionSort } from "@/algorithms/sort/selection";
import { instrument, instrument2 } from "@/utils/algorithmInstrumentation";

export type SortTrace = {
  input: number[];
  output: number[];
  frames: number[][];
  events: string[];
};

export type SearchTrace = {
  probes: number[];
  windows: number[];
  events: string[];
  foundIndex: number;
};

const MAX_FRAMES = 18;

const sortAlgorithms: Record<string, (source: number[]) => number[]> = {
  "bubble-sort": bubbleSort,
  "insertion-sort": insertionSort,
  "selection-sort": selectionSort,
  "merge-sort": mergeSort,
  "quick-sort": quickSort,
  "heap-sort": heapSort,
};

const searchAlgorithms: Record<
  string,
  (values: number[], target: number) => number
> = {
  "linear-search": linearSearch,
  "binary-search": binarySearch,
  "jump-search": jumpSearch,
  "exponential-search": exponentialSearch,
};

const compressFrames = <T>(values: T[], maxFrames: number): T[] => {
  if (values.length <= maxFrames) {
    return values;
  }

  const indexes = new Set<number>([0, values.length - 1]);
  const lastIndex = values.length - 1;

  for (let index = 1; index < maxFrames - 1; index += 1) {
    indexes.add(Math.round((index / (maxFrames - 1)) * lastIndex));
  }

  return Array.from(indexes)
    .sort((left, right) => left - right)
    .map((index) => values[index]);
};

const finalizeSortTrace = (
  source: number[],
  values: number[],
  frames: number[][],
  events: string[],
): SortTrace => {
  return {
    input: [...source],
    output: [...values],
    frames: compressFrames(frames, MAX_FRAMES),
    events: compressFrames(events, MAX_FRAMES),
  };
};

const finalizeSearchTrace = (
  probes: number[],
  windows: number[],
  events: string[],
  foundIndex: number,
): SearchTrace => {
  return {
    probes: compressFrames(probes, MAX_FRAMES),
    windows: compressFrames(windows, MAX_FRAMES),
    events: compressFrames(events, MAX_FRAMES),
    foundIndex,
  };
};

const arraysEqual = (left: number[], right: number[]): boolean => {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
};

export const buildSortTrace = (
  algorithmKey: string,
  source: number[],
): SortTrace => {
  const sortAlgorithm = sortAlgorithms[algorithmKey];

  if (sortAlgorithm === undefined) {
    const output = [...source].sort((left, right) => left - right);

    return {
      input: [...source],
      output,
      frames: [[...source], output],
      events: ["Initial sample", "Sorted sample"],
    };
  }

  const { result, metrics } = instrument(sortAlgorithm, source);

  const frames = [[...source], ...metrics.snapshots];
  const events = ["Initial array", ...metrics.events];

  if (!arraysEqual(frames[frames.length - 1] ?? [], result)) {
    frames.push([...result]);
    events.push("Sorted sample");
  }

  return finalizeSortTrace(source, result, frames, events);
};

export const buildSearchTrace = (
  algorithmKey: string,
  values: number[],
  target: number,
): SearchTrace => {
  const searchAlgorithm = searchAlgorithms[algorithmKey];

  if (searchAlgorithm === undefined) {
    return {
      probes: [],
      windows: [],
      events: ["No trace available."],
      foundIndex: -1,
    };
  }

  const { result, metrics } = instrument2(searchAlgorithm, values, target);

  const reads = metrics.ops.filter((operation) => operation.kind === "read");
  const probes: number[] = [];
  const windows: number[] = [];
  const events: string[] = [];

  let minIndex = Number.POSITIVE_INFINITY;
  let maxIndex = Number.NEGATIVE_INFINITY;

  for (const operation of reads) {
    if (operation.index < minIndex) minIndex = operation.index;
    if (operation.index > maxIndex) maxIndex = operation.index;

    probes.push(operation.index + 1);
    windows.push(maxIndex - minIndex + 1);
    events.push(`Read index ${operation.index} (value ${operation.value}).`);
  }

  if (events.length === 0) {
    events.push(result === -1 ? "Target not found." : "Target located.");
  }

  return finalizeSearchTrace(probes, windows, events, result);
};
