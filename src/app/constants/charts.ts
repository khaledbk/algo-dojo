export const CHART_COPY = {
  benchmarkNotes: [
    "Measured line uses this run's real benchmark timings on a normalized trend scale.",
    "Expected line shows the separately normalized learning shape for this order.",
    "Use the table for actual milliseconds; use the lines to compare trend direction, not absolute vertical distance.",
  ],
  comparisonNotes: [
    "The line chart compares measured timing growth on one shared normalized scale.",
    "The bar chart uses the largest input sample from this benchmark run.",
    "The table compares measured milliseconds and expected orders together.",
  ],
  benchmarkTableHeaders: ["#", "size", "avg ms", "order"],
  comparisonTableHeaders: ["algorithm", "last ms", "order"],
  comparisonTitleSuffix: " comparison",
} as const;

export const CHART_LIMITS = {
  labelWidth: 12,
  roundPrecision: 3,
  maxExponentialSize: 20,
  maxFactorialSize: 9,
  graphEdgeScale: 3,
} as const;

export const formatExpectedBenchmarkNote = (graphOrder: string): string => {
  return `Expected line shows the separately normalized ${graphOrder} learning shape.`;
};
