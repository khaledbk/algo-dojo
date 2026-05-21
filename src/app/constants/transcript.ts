import type { TranscriptSpeed } from "@/app/types/demo";

type TranscriptDelayProfile = {
  section: number;
  line: number;
  row: number;
  graph: number;
};

export const TRANSCRIPT_DELAYS: Record<
  TranscriptSpeed,
  TranscriptDelayProfile
> = {
  fast: {
    section: 45,
    line: 12,
    row: 6,
    graph: 90,
  },
  normal: {
    section: 90,
    line: 28,
    row: 14,
    graph: 160,
  },
  slow: {
    section: 130,
    line: 55,
    row: 24,
    graph: 240,
  },
};

export const TRANSCRIPT_COPY = {
  learningNotesHeading: "Learning notes:",
  complexitySummaryHeading: "Complexity summary:",
  benchmarkInlineDashboardNotice:
    "The benchmark table and Big O chart are rendered in the dashboard panels for this run.",
  benchmarkChartFallbackNotice:
    "Chart rendering now stays inside the terminal dashboard. The benchmark table above remains available here.",
  comparisonInlineDashboardNotice:
    "The comparison table and chart are rendered in the dashboard panels for this run.",
  comparisonChartFallbackNotice:
    "Comparison charts now render in the terminal dashboard path. The timing table above remains available here.",
  legendLabel: "Legend:",
  xAxisLabel: "X axis:",
  yAxisLabel: "Y axis:",
} as const;

export const formatTimingSamplesHeading = (title: string): string => {
  return `Timing samples for ${title}:`;
};

export const formatMeasuredChartHeading = (title: string): string => {
  return `Measured timing and expected growth guide for ${title}:`;
};

export const formatComparisonHeading = (title: string): string => {
  return `Timing comparison for ${title}:`;
};

export const formatComparisonChartHeading = (title: string): string => {
  return `Comparison graph for ${title}:`;
};

export const formatNormalizedYAxisLabel = (graphOrder: string): string => {
  return `normalized trend score for measured timing and the expected ${graphOrder} shape.`;
};
