import { DASHBOARD_COMPARISON_PALETTE } from "@/app/constants/dashboard";
import {
  computeSeriesStats,
  escapeMarkupBraces,
  formatMs,
  truncate,
  wrapDashboardSubdued,
} from "@/app/dashboard/shared/markup";
import type {
  DashboardBenchmarkChart,
  DashboardComparisonChart,
} from "@/app/dashboard/types";

const renderLegendNotes = (notes: string[]): string => {
  if (notes.length === 0) {
    return "";
  }

  return notes
    .map((note) => wrapDashboardSubdued(`\u2022 ${escapeMarkupBraces(note)}`))
    .join("\n");
};

export const renderBenchmarkLegend = (
  chart: DashboardBenchmarkChart,
): string => {
  const lines: string[] = [];
  lines.push(
    `{cyan-fg}{bold}${escapeMarkupBraces(chart.title)}{/bold}{/cyan-fg}`,
  );
  lines.push("");

  const measuredStats = computeSeriesStats(chart.measured.y);
  const expectedStats = computeSeriesStats(chart.expected.y);

  lines.push(`{cyan-fg}{bold}\u25CF measured{/bold}{/cyan-fg}`);
  lines.push(
    `  latest ${formatMs(measuredStats.latest)}   mean ${formatMs(measuredStats.mean)}   growth \u00D7${measuredStats.growth.toFixed(2)}`,
  );
  lines.push("");
  lines.push(
    `{yellow-fg}{bold}\u25CF expected ${escapeMarkupBraces(chart.expected.label)}{/bold}{/yellow-fg}`,
  );
  lines.push(
    `  latest ${formatMs(expectedStats.latest)}   mean ${formatMs(expectedStats.mean)}   growth \u00D7${expectedStats.growth.toFixed(2)}`,
  );

  if (chart.notes.length > 0) {
    lines.push("");
    lines.push(renderLegendNotes(chart.notes));
  }

  return lines.join("\n");
};

export const renderComparisonLegend = (
  chart: DashboardComparisonChart,
): string => {
  const lines: string[] = [];
  lines.push(
    `{cyan-fg}{bold}${escapeMarkupBraces(chart.title)}{/bold}{/cyan-fg}`,
  );
  lines.push("");

  for (let index = 0; index < chart.series.length; index += 1) {
    const series = chart.series[index];
    const color =
      DASHBOARD_COMPARISON_PALETTE[index % DASHBOARD_COMPARISON_PALETTE.length];
    const stats = computeSeriesStats(series.y);

    lines.push(
      `{${color}-fg}{bold}\u25CF ${escapeMarkupBraces(series.title)}{/bold}{/${color}-fg}`,
    );
    lines.push(
      `  latest ${formatMs(stats.latest)}   mean ${formatMs(stats.mean)}   growth \u00D7${stats.growth.toFixed(2)}`,
    );
  }

  if (chart.notes.length > 0) {
    lines.push("");
    lines.push(renderLegendNotes(chart.notes));
  }

  return lines.join("\n");
};

export const renderBenchmarkLineChartLabel = (title: string): string => {
  return ` ${truncate(title, 52)} `;
};

export const renderBenchmarkLineLegend = (expectedLabel: string): string => {
  return [
    `{cyan-fg}\u25cf measured{/cyan-fg}`,
    `{yellow-fg}\u25cf ${escapeMarkupBraces(`expected ${expectedLabel}`)}{/yellow-fg}`,
  ].join("   ");
};

export const buildBenchmarkBarTitles = (count: number): string[] => {
  return Array.from({ length: count }, (_, index) => String(index + 1));
};

export const renderBenchmarkBarChartLabel = (title: string): string => {
  return ` ${truncate(title, 36)} — bars · sample # \u2192 · y = ms `;
};

export const renderComparisonBarChartLabel = (title: string): string => {
  return ` ${truncate(title, 36)} — bars · latest run · y = ms `;
};

export const renderComparisonLineChartLabel = (
  title: string,
  series: ReadonlyArray<{ title: string; color: string }>,
): string => {
  const swatches = series
    .map((entry) => {
      return `{${entry.color}-fg}\u25cf ${escapeMarkupBraces(truncate(entry.title, 14))}{/${entry.color}-fg}`;
    })
    .join(" ");

  return ` ${truncate(title, 24)} — comparison ${swatches} `;
};

export const chartText = {
  assessment: "Assessment Progress",
  challenge: "Challenge Progress",
};
