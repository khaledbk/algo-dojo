import { getAppDashboard } from "@/app/appDashboard";
import { getComplexityName } from "@/app/constants/algorithms";
import {
  CHART_COPY,
  CHART_LIMITS,
  formatExpectedBenchmarkNote,
} from "@/app/constants/charts";
import { buildBenchmarkBarTitles } from "@/app/dashboard/shared/formatting";
import { supportsRawTerminal } from "@/app/shell/runtime";
import {
  buildExpectedSeries,
  normalizeSeriesCollection,
  normalizeSeries,
} from "@/app/services/dashboard/chartMath";
import type {
  BenchmarkPoint,
  ComparisonDefinition,
  ComplexityOrder,
} from "@/app/types/algorithms";

export const showBenchmarkChart = async (options: {
  title: string;
  graphOrder: ComplexityOrder;
  benchmarkPoints: BenchmarkPoint[];
}): Promise<void> => {
  const dashboard = getAppDashboard();
  if (
    dashboard === undefined ||
    !dashboard.available ||
    !supportsRawTerminal()
  ) {
    return;
  }
  if (options.benchmarkPoints.length === 0) {
    return;
  }

  const xValues = options.benchmarkPoints.map((point) => String(point.size));
  const measuredValues = options.benchmarkPoints.map(
    (point) => point.elapsedMs,
  );
  const measuredY = normalizeSeries(measuredValues);
  const expectedY = buildExpectedSeries(
    options.benchmarkPoints.map((point) => point.size),
    options.graphOrder,
  );

  await dashboard.showBenchmarkChart({
    title: `${options.title} — ${options.graphOrder}`,
    notes: [
      CHART_COPY.benchmarkNotes[0],
      formatExpectedBenchmarkNote(options.graphOrder),
      `Expected category: ${getComplexityName(options.graphOrder)}.`,
      CHART_COPY.benchmarkNotes[2],
    ],
    measured: { x: xValues, y: measuredY },
    expected: { label: options.graphOrder, x: xValues, y: expectedY },
    table: {
      headers: [...CHART_COPY.benchmarkTableHeaders],
      rows: options.benchmarkPoints.map((point, index) => [
        String(index + 1),
        String(point.size),
        formatMilliseconds(point.elapsedMs),
        options.graphOrder,
      ]),
    },
    bars: {
      titles: buildBenchmarkBarTitles(options.benchmarkPoints.length),
      data: measuredY,
    },
  });
};

export const showComparisonChart = async (options: {
  title: string;
  comparison: ComparisonDefinition[];
}): Promise<void> => {
  const dashboard = getAppDashboard();
  if (
    dashboard === undefined ||
    !dashboard.available ||
    !supportsRawTerminal()
  ) {
    return;
  }
  if (options.comparison.length === 0) {
    return;
  }

  const xValues = options.comparison[0].points.map((point) =>
    String(point.size),
  );
  const measuredSeries = normalizeSeriesCollection(
    options.comparison.map((entry) => {
      return entry.points.map((point) => point.elapsedMs);
    }),
  );

  await dashboard.showComparisonChart({
    title: `${options.title}${CHART_COPY.comparisonTitleSuffix}`,
    notes: [...CHART_COPY.comparisonNotes],
    series: options.comparison.map((entry, index) => {
      return {
        title: entry.label,
        x: xValues,
        y: measuredSeries[index] ?? [],
      };
    }),
    table: {
      headers: [...CHART_COPY.comparisonTableHeaders],
      rows: options.comparison.map((entry) => {
        const lastPoint = entry.points[entry.points.length - 1];
        return [
          entry.label,
          formatMilliseconds(lastPoint?.elapsedMs ?? 0),
          entry.graphOrder,
        ];
      }),
    },
    bars: {
      titles: options.comparison.map((entry) =>
        truncate(entry.label, CHART_LIMITS.labelWidth),
      ),
      data: options.comparison.map((entry) => {
        return round(entry.points[entry.points.length - 1]?.elapsedMs ?? 0);
      }),
    },
  });
};

const formatMilliseconds = (value: number): string => {
  if (value >= 10) {
    return value.toFixed(2);
  }
  if (value >= 1) {
    return value.toFixed(3);
  }
  if (value >= 0.01) {
    return value.toFixed(4);
  }
  return value.toFixed(6);
};

const round = (value: number): number => {
  return Number(value.toFixed(CHART_LIMITS.roundPrecision));
};

const truncate = (value: string, width: number): string => {
  if (value.length <= width) {
    return value;
  }
  return `${value.slice(0, Math.max(width - 1, 1))}…`;
};
