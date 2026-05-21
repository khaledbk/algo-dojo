export const BENCHMARK_COMPARISON_CHARS = [
  "*",
  "+",
  "x",
  "o",
  "=",
  "%",
  "@",
  "~",
];

export const BENCHMARK_SAMPLE_POINT_LIMITS = {
  min: 5,
  max: 36,
} as const;

export const BENCHMARK_DASHBOARD_BAR_LAYOUT = {
  paneWidthRatio: 0.6,
  xOffset: 0,
  barWidth: 2,
  barSpacing: 2,
  minGap: 0,
  fallbackTerminalColumns: 144,
} as const;

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

export const getBenchmarkSamplePointLimit = (
  terminalColumns: number | undefined = process.stdout.columns,
): number => {
  const safeColumns = Math.max(
    terminalColumns ?? BENCHMARK_DASHBOARD_BAR_LAYOUT.fallbackTerminalColumns,
    80,
  );
  const barPaneWidth = Math.max(
    20,
    Math.floor(safeColumns * BENCHMARK_DASHBOARD_BAR_LAYOUT.paneWidthRatio) - 2,
  );
  const effectiveSpacing = Math.max(
    BENCHMARK_DASHBOARD_BAR_LAYOUT.barSpacing,
    BENCHMARK_DASHBOARD_BAR_LAYOUT.barWidth +
      BENCHMARK_DASHBOARD_BAR_LAYOUT.minGap,
  );
  const sampleCount = Math.floor(
    (barPaneWidth - BENCHMARK_DASHBOARD_BAR_LAYOUT.xOffset) / effectiveSpacing,
  );

  return clamp(
    sampleCount,
    BENCHMARK_SAMPLE_POINT_LIMITS.min,
    BENCHMARK_SAMPLE_POINT_LIMITS.max,
  );
};

export const BENCHMARK_PREVIEW_LIMITS = {
  array: 12,
  matrixRows: 4,
} as const;
