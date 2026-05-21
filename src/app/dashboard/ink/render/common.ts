import chalk from "chalk";
import type { DashboardAuxiliaryPanel } from "@/app/dashboard/types";

const colorByName = {
  red: chalk.red,
  green: chalk.green,
  yellow: chalk.yellow,
  blue: chalk.blue,
  magenta: chalk.magenta,
  cyan: chalk.cyan,
};

export const sliceBottom = (
  lines: string[],
  height: number,
  offset: number,
): string[] => {
  const start = Math.max(0, lines.length - height - offset);
  return lines.slice(start, start + height);
};

export const renderAuxiliaryLines = (
  panel: DashboardAuxiliaryPanel | null,
): string[] => {
  if (panel === null) {
    return [];
  }

  if (panel.preserveFormatting === true) {
    return panel.lines;
  }

  const tone = colorByName[panel.tone ?? "cyan"] ?? chalk.cyan;
  return panel.lines.map((line) => {
    if (line.length === 0) {
      return "";
    }

    return tone(line);
  });
};
