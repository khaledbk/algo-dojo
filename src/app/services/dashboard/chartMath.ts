import { CHART_LIMITS } from "@/app/constants/charts";
import { COMPLEXITY_ORDER, type ComplexityOrder } from "@/app/types/algorithms";

const LINE_CHART_CANVAS_HEIGHT_SCALE = 4;
const LINE_CHART_CANVAS_HEIGHT_OFFSET = 8;
const LINE_CHART_Y_PADDING = 11;
const LINE_CHART_ROW_PIXEL_HEIGHT = 4;

export const normalizeSeries = (values: number[]): number[] => {
  const maxValue = getScaleMax(values);

  return values.map((value) => round((value / maxValue) * 100));
};

export const normalizeSeriesCollection = (
  seriesCollection: number[][],
): number[][] => {
  const maxValue = getScaleMax(seriesCollection.flat());

  return seriesCollection.map((values) => {
    return values.map((value) => round((value / maxValue) * 100));
  });
};

export const buildExpectedSeries = (
  sizes: number[],
  graphOrder: ComplexityOrder,
): number[] => {
  return normalizeSeries(buildRawExpectedSeries(sizes, graphOrder));
};

export const buildSharedAxisExpectedSeriesCollection = (
  sizes: number[],
  graphOrders: ComplexityOrder[],
): number[][] => {
  const rawSeries = graphOrders.map((graphOrder) => {
    return buildRawExpectedSeries(sizes, graphOrder);
  });

  return normalizeSeriesCollection(rawSeries);
};

export const separateBenchmarkSeriesForDisplay = (options: {
  measured: number[];
  expected: number[];
  chartHeightRows?: number;
}): { measured: number[]; expected: number[] } => {
  const chartHeightRows = Math.max(2, options.chartHeightRows ?? 21);
  const maxSeriesValue = Math.max(
    100,
    ...options.measured,
    ...options.expected,
  );
  const rowStep = getLineChartRowValueStep(maxSeriesValue, chartHeightRows);

  return {
    measured: [...options.measured],
    expected: options.expected.map((value, index) => {
      const measuredValue = options.measured[index];

      if (measuredValue === undefined) {
        return value;
      }

      const measuredRow = getLineChartRow(
        measuredValue,
        maxSeriesValue,
        chartHeightRows,
      );
      if (
        getLineChartRow(value, maxSeriesValue, chartHeightRows) !== measuredRow
      ) {
        return value;
      }

      const candidates = [
        value + rowStep,
        value - rowStep,
        value + rowStep * 2,
        value - rowStep * 2,
      ];

      for (const candidate of candidates) {
        const clampedCandidate = round(clamp(candidate, 0, maxSeriesValue));
        if (
          getLineChartRow(clampedCandidate, maxSeriesValue, chartHeightRows) !==
          measuredRow
        ) {
          return clampedCandidate;
        }
      }

      return value;
    }),
  };
};

export const evaluateComplexity = (
  size: number,
  graphOrder: ComplexityOrder,
): number => {
  switch (graphOrder) {
    case COMPLEXITY_ORDER.constant:
      return 1;
    case COMPLEXITY_ORDER.logarithmic:
      return Math.log2(Math.max(2, size));
    case COMPLEXITY_ORDER.fractionalPower:
      return Math.sqrt(size);
    case COMPLEXITY_ORDER.linear:
      return size;
    case COMPLEXITY_ORDER.linearithmic:
      return size * Math.log2(Math.max(2, size));
    case COMPLEXITY_ORDER.quadratic:
      return size * size;
    case COMPLEXITY_ORDER.exponential:
      return Math.pow(2, Math.min(size, CHART_LIMITS.maxExponentialSize));
    case COMPLEXITY_ORDER.factorial:
      return factorial(Math.min(size, CHART_LIMITS.maxFactorialSize));
    case COMPLEXITY_ORDER.linearGraph:
      return size * CHART_LIMITS.graphEdgeScale;
  }
};

const buildRawExpectedSeries = (
  sizes: number[],
  graphOrder: ComplexityOrder,
): number[] => {
  return sizes.map((size) => evaluateComplexity(size, graphOrder));
};

const factorial = (value: number): number => {
  let result = 1;

  for (let current = 2; current <= value; current += 1) {
    result *= current;
  }

  return result;
};

const round = (value: number): number => {
  return Number(value.toFixed(CHART_LIMITS.roundPrecision));
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

const getScaleMax = (values: number[]): number => {
  return Math.max(Number.EPSILON, ...values);
};

const getLineChartRow = (
  value: number,
  maxSeriesValue: number,
  chartHeightRows: number,
): number => {
  const canvasHeight =
    chartHeightRows * LINE_CHART_CANVAS_HEIGHT_SCALE -
    LINE_CHART_CANVAS_HEIGHT_OFFSET;
  const scaledMax = maxSeriesValue + maxSeriesValue * 0.2;
  const pixel =
    canvasHeight -
    LINE_CHART_Y_PADDING -
    (((canvasHeight - LINE_CHART_Y_PADDING) / scaledMax) * value + 2);

  return Math.floor(pixel / LINE_CHART_ROW_PIXEL_HEIGHT);
};

const getLineChartRowValueStep = (
  maxSeriesValue: number,
  chartHeightRows: number,
): number => {
  const canvasHeight =
    chartHeightRows * LINE_CHART_CANVAS_HEIGHT_SCALE -
    LINE_CHART_CANVAS_HEIGHT_OFFSET;
  const drawableHeight = Math.max(1, canvasHeight - LINE_CHART_Y_PADDING);
  const scaledMax = maxSeriesValue + maxSeriesValue * 0.2;

  return (scaledMax * LINE_CHART_ROW_PIXEL_HEIGHT) / drawableHeight + 0.25;
};
