import type { TextStyler } from "@/utils/terminalTheme";

export const COMPLEXITY_ORDER = {
  constant: "O(1)",
  logarithmic: "O(log n)",
  fractionalPower: "O(√n)",
  linear: "O(n)",
  linearithmic: "O(n log n)",
  quadratic: "O(n²)",
  exponential: "O(2ⁿ)",
  factorial: "O(n!)",
  linearGraph: "O(V + E)",
} as const;

export type ComplexityOrder =
  (typeof COMPLEXITY_ORDER)[keyof typeof COMPLEXITY_ORDER];

export type ComplexityNotation = ComplexityOrder | "O(V)";

export const COMPLEXITY_NAME = {
  constant: "Constant",
  logarithmic: "Logarithmic",
  fractionalPower: "Fractional Power",
  linear: "Linear",
  linearithmic: "Linearithmic",
  quadratic: "Quadratic",
  exponential: "Exponential",
  factorial: "Factorial",
  linearGraph: "Linear Graph",
} as const;

export type ComplexityName =
  (typeof COMPLEXITY_NAME)[keyof typeof COMPLEXITY_NAME];

export const ALGORITHM_TECHNIQUE = {
  bruteForce: "Brute Force",
  divideAndConquer: "Divide and Conquer",
  decreaseAndConquer: "Decrease and Conquer",
  incremental: "Incremental",
  heapBased: "Heap-Based",
  blockSearch: "Block Search",
  rangeExpansion: "Range Expansion",
  backtracking: "Backtracking",
  traversal: "Traversal",
  dataStructureOperations: "Data Structure Operations",
} as const;

export type AlgorithmTechnique =
  (typeof ALGORITHM_TECHNIQUE)[keyof typeof ALGORITHM_TECHNIQUE];

type ComplexityProfile = {
  bestCase: ComplexityNotation;
  averageCase: ComplexityNotation;
  worstCase: ComplexityNotation;
  auxiliarySpace: ComplexityNotation;
  graphOrder: ComplexityOrder;
};

export type BenchmarkPoint = {
  size: number;
  elapsedMs: number;
};

export type AlgorithmDefinitionBase = {
  key: string;
  label: string;
  description: string;
  learningNotes: string[];
  technique: AlgorithmTechnique;
  complexity: ComplexityProfile;
  minInputSize: number;
  defaultMaxInputSize: number;
  maxInputSize: number;
  benchmarkRepetitions: (size: number) => number;
};

export type SortAlgorithmDefinition = AlgorithmDefinitionBase & {
  isStable: boolean;
  isInPlace: boolean;
  run: (values: number[]) => number[];
};

export type SearchAlgorithmDefinition = AlgorithmDefinitionBase & {
  requiresSortedInput: boolean;
  run: (values: number[], target: number) => number;
};

export type CombinationInputDefinition = {
  inputSummary: string;
  execute: () => number[][];
};

export type DataStructureExample = {
  inputSummary: string;
  outputSummary: string;
};

export type CombinationAlgorithmDefinition = AlgorithmDefinitionBase & {
  resultLabel: string;
  createInput: (size: number) => CombinationInputDefinition;
  previewOutput: (result: number[][]) => string;
};

export type DataStructureAlgorithmDefinition = AlgorithmDefinitionBase & {
  inputSizeLabel: string;
  createExample: (size: number) => DataStructureExample;
  benchmark: (size: number) => void;
};

export type ComparisonDefinition = {
  label: string;
  graphOrder: ComplexityOrder;
  points: BenchmarkPoint[];
  char: string;
  style: TextStyler;
};

export type SearchTargetMode = "present" | "missing";
