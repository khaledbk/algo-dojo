import chalk from "chalk";
import {
  colorByName,
  renderLegendLines,
} from "@/app/dashboard/ink/charts/shared";

export const renderBarChart = (options: {
  titles: string[];
  data: number[];
  width: number;
  height: number;
  color?: string;
  legendEntries?: Array<{ color: string; label: string; swatch?: string }>;
  maxLegendLines?: number;
}): string[] => {
  const width = Math.max(10, options.width);
  const height = Math.max(4, options.height);
  const legendLines = renderLegendLines({
    width,
    maxLines: Math.max(0, Math.min(options.maxLegendLines ?? 1, height - 2)),
    entries: options.legendEntries ?? [],
  });
  const plotHeight = Math.max(1, height - 1 - legendLines.length);
  const count = Math.max(1, options.data.length);
  const barWidth = Math.min(2, Math.max(1, Math.floor(width / count)));
  const totalBarWidth = Math.min(width, count * barWidth);
  const totalGapWidth = Math.max(0, width - totalBarWidth);
  const gapCount = Math.max(0, count - 1);
  const baseGapWidth =
    gapCount === 0 ? 0 : Math.floor(totalGapWidth / gapCount);
  const extraGapWidth = gapCount === 0 ? 0 : totalGapWidth % gapCount;
  const maxValue = Math.max(1, ...options.data);
  const color = colorByName[options.color ?? "blue"] ?? chalk.blue;
  const rows = Array.from({ length: plotHeight }, () =>
    Array.from({ length: width }, () => " "),
  );

  const getBarLeft = (index: number): number => {
    if (index <= 0) {
      return 0;
    }

    return (
      index * barWidth + index * baseGapWidth + Math.min(index, extraGapWidth)
    );
  };

  for (let index = 0; index < count; index += 1) {
    const value = options.data[index] ?? 0;
    const barHeight = Math.max(
      value > 0 ? 1 : 0,
      Math.round((value / maxValue) * (plotHeight - 1)),
    );
    const left = getBarLeft(index);

    for (let row = 0; row < barHeight; row += 1) {
      const y = plotHeight - 1 - row;
      for (let x = left; x < Math.min(width, left + barWidth); x += 1) {
        rows[y]![x] = color("█");
      }
    }
  }

  const labelRow = Array.from({ length: width }, () => " ");
  for (let index = 0; index < options.titles.length; index += 1) {
    const label = options.titles[index] ?? "";
    const left = getBarLeft(index);
    for (
      let offset = 0;
      offset < label.length && left + offset < width;
      offset += 1
    ) {
      labelRow[left + offset] = label[offset] ?? " ";
    }
  }

  return [
    ...rows.map((row) => row.join("")),
    chalk.gray(labelRow.join("")),
    ...legendLines,
  ].slice(0, height);
};
