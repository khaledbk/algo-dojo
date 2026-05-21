import chalk from "chalk";
import { buildBenchmarkBarTitles } from "@/app/dashboard/shared/formatting";

export const renderPreviewLines = (options: {
  title: string;
  minInputSize: number;
  maxPreviewSize: number;
  kind: "benchmark" | "comparison";
  series: Array<{ label: string; graphOrder: string }>;
}): string[] => {
  const lines = [
    chalk.bold.cyan(options.title),
    "",
    chalk.gray(`Mode: ${options.kind}`),
    chalk.gray(
      `Preview sizes: ${options.minInputSize} → ${options.maxPreviewSize}`,
    ),
    "",
  ];

  for (const series of options.series) {
    lines.push(
      `${chalk.yellow(series.label)}  ${chalk.gray(series.graphOrder)}`,
    );
  }

  if (options.kind === "benchmark") {
    lines.push(
      "",
      chalk.gray(
        `Bars: ${buildBenchmarkBarTitles(options.maxPreviewSize > 10 ? 6 : 4).join(" ")}`,
      ),
    );
  }

  return lines;
};
