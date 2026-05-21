import { DASHBOARD_COMPARISON_PALETTE } from "@/app/constants/dashboard";
import { separateBenchmarkSeriesForDisplay } from "@/app/services/dashboard/chartMath";
import type {
  DashboardBenchmarkChart,
  DashboardComparisonChart,
} from "@/app/dashboard/types";
import { renderSeriesChart } from "@/app/dashboard/ink/charts/shared";

export const renderBenchmarkLineChart = (options: {
  chart: DashboardBenchmarkChart;
  width: number;
  height: number;
}): string[] => {
  const separated = separateBenchmarkSeriesForDisplay({
    measured: options.chart.measured.y,
    expected: options.chart.expected.y,
    chartHeightRows: options.height,
  });

  return renderSeriesChart({
    width: options.width,
    height: options.height,
    xAxisLabels: options.chart.measured.x,
    series: [
      { color: "cyan", y: separated.measured },
      { color: "yellow", y: separated.expected },
    ],
    legendEntries: [
      { color: "cyan", label: "measured" },
      { color: "yellow", label: `expected ${options.chart.expected.label}` },
    ],
    maxLegendLines: 1,
  });
};

export const renderComparisonLineChart = (options: {
  chart: DashboardComparisonChart;
  width: number;
  height: number;
}): string[] => {
  return renderSeriesChart({
    width: options.width,
    height: options.height,
    xAxisLabels: options.chart.series[0]?.x ?? [],
    series: options.chart.series.map((series, index) => {
      return {
        color:
          DASHBOARD_COMPARISON_PALETTE[
            index % DASHBOARD_COMPARISON_PALETTE.length
          ] ?? "white",
        y: series.y,
      };
    }),
    legendEntries: options.chart.series.map((series, index) => {
      return {
        color:
          DASHBOARD_COMPARISON_PALETTE[
            index % DASHBOARD_COMPARISON_PALETTE.length
          ] ?? "white",
        label: series.title,
      };
    }),
    maxLegendLines: 2,
  });
};
