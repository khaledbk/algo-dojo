import type {
  AlgorithmTechnique,
  ComplexityNotation,
  ComplexityOrder,
} from "@/app/types/algorithms";
import type { BenchmarkRepetitionMeta } from "@/app/catalog/sources/sourceBackedBenchmark";

export type MeasuredComplexityMeta = {
  time: string;
  space: string;
  bestCase: ComplexityNotation;
  averageCase: ComplexityNotation;
  worstCase: ComplexityNotation;
  auxiliarySpace: ComplexityNotation;
  graphOrder: ComplexityOrder;
};

export type MeasuredDefaultsMeta = {
  minInputSize: number;
  defaultMaxInputSize: number;
  maxInputSize: number;
  benchmarkRepetitions: BenchmarkRepetitionMeta;
};

export type MeasuredBaseMeta = {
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

export type MeasuredSortMeta = MeasuredBaseMeta & {
  kind: "sort";
  isStable: boolean;
  isInPlace: boolean;
};

export type MeasuredSearchMeta = MeasuredBaseMeta & {
  kind: "search";
  requiresSortedInput: boolean;
};

export type MeasuredCombinationInputBuilder =
  | { kind: "sequence"; start?: number }
  | { kind: "candidates-target"; start?: number; targetMultiplier: number };

export type MeasuredCombinationMeta = MeasuredBaseMeta & {
  kind: "combination";
  resultLabel: string;
  inputBuilder: MeasuredCombinationInputBuilder;
};

export type MeasuredAlgorithmMeta =
  | MeasuredSortMeta
  | MeasuredSearchMeta
  | MeasuredCombinationMeta;

export type MeasuredAlgorithmEnvelope = {
  key: string;
  category: string;
  label: string;
  module: string;
  entry?: string;
  prepare?: string | null;
  meta: MeasuredAlgorithmMeta;
};
