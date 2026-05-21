import chalk from "chalk";
import { DASHBOARD_PROGRESS_BAR_WIDTH } from "@/app/constants/dashboard";
import type { DashboardSideMetrics } from "@/app/dashboard/types";
import { visibleWidth } from "@/app/ink/text";

export const renderSideMetricsLines = (
  metrics: DashboardSideMetrics | null,
  width?: number,
): string[] => {
  if (metrics === null) {
    return [];
  }

  const lines: string[] = [chalk.bold(metrics.title)];
  if (metrics.stageLabel !== undefined) {
    lines.push(chalk.gray(metrics.stageLabel));
  }
  lines.push("");

  const metricBars = [
    ...(metrics.progressPercent === undefined
      ? []
      : [{ label: "Progress:", percent: metrics.progressPercent }]),
    ...(metrics.primaryMetricLabel === undefined ||
    metrics.primaryMetricPercent === undefined
      ? []
      : [
          {
            label: `${metrics.primaryMetricLabel}:`,
            percent: metrics.primaryMetricPercent,
          },
        ]),
  ];

  if (metricBars.length > 0) {
    const labelWidth = metricBars.reduce((max, entry) => {
      return Math.max(max, visibleWidth(entry.label));
    }, 0);
    const availableWidth = Math.max(8, (width ?? 0) - labelWidth - 6);
    const maxBarWidth = Math.min(DASHBOARD_PROGRESS_BAR_WIDTH, availableWidth);

    for (const entry of metricBars) {
      const clamped = Math.max(0, Math.min(100, entry.percent));
      const filled = Math.round((clamped / 100) * maxBarWidth);
      const bar = `${"█".repeat(filled)}${"░".repeat(Math.max(0, maxBarWidth - filled))}`;
      lines.push(
        `${entry.label.padEnd(labelWidth, " ")} ${bar} ${entry.percent}%`,
      );
    }
  }

  if (
    metrics.progressPercent !== undefined ||
    metrics.primaryMetricPercent !== undefined
  ) {
    lines.push("");
  }

  if (metrics.detailLines !== undefined && metrics.detailLines.length > 0) {
    lines.push("", ...metrics.detailLines);
  }

  const keyWidth = metrics.rows.reduce(
    (max, [key]) => Math.max(max, key.length),
    0,
  );
  if (metrics.rows.length > 0) {
    lines.push("");
  }
  for (const [key, value] of metrics.rows) {
    lines.push(`${key.padEnd(keyWidth, " ")}  ${value}`);
  }

  return lines;
};
