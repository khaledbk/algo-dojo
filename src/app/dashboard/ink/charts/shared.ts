import chalk from "chalk";
import Canvas from "drawille";
import { clipAnsi, visibleWidth } from "@/app/ink/text";

export type Colorizer = (value: string) => string;

const DRAWILLE_X_SCALE = 2;
const DRAWILLE_Y_SCALE = 4;
const LEGEND_SEPARATOR = "   ";
const LEGEND_LABEL = "Legend:";

export const colorByName: Record<string, Colorizer> = {
  black: chalk.black,
  red: chalk.red,
  green: chalk.green,
  yellow: chalk.yellow,
  blue: chalk.blue,
  magenta: chalk.magenta,
  cyan: chalk.cyan,
  white: chalk.white,
  gray: chalk.gray,
};

const strokeCanvasLine = (
  canvas: Canvas,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void => {
  let currentX = Math.round(x0);
  let currentY = Math.round(y0);
  const targetX = Math.round(x1);
  const targetY = Math.round(y1);
  const deltaX = Math.abs(targetX - currentX);
  const deltaY = Math.abs(targetY - currentY);
  const stepX = currentX < targetX ? 1 : -1;
  const stepY = currentY < targetY ? 1 : -1;
  let error = deltaX - deltaY;

  while (true) {
    canvas.set(currentX, currentY);

    if (currentX === targetX && currentY === targetY) {
      return;
    }

    const errorStep = error * 2;
    if (errorStep > -deltaY) {
      error -= deltaY;
      currentX += stepX;
    }
    if (errorStep < deltaX) {
      error += deltaX;
      currentY += stepY;
    }
  }
};

const normalizeCanvasFrame = (
  frame: string,
  width: number,
  height: number,
): string[] => {
  const rawLines = frame.length === 0 ? [] : frame.split("\n");
  const lines = rawLines
    .slice(0, height)
    .map((line) => line.padEnd(width, " "));

  while (lines.length < height) {
    lines.push(" ".repeat(width));
  }

  return lines.map((line) => line.slice(0, width));
};

const renderDrawilleSeries = (options: {
  width: number;
  height: number;
  series: Array<{ color: string; y: number[] }>;
}): string[] => {
  const pixelWidth = Math.max(4, options.width * DRAWILLE_X_SCALE);
  const pixelHeight = Math.max(8, options.height * DRAWILLE_Y_SCALE);
  const frames = options.series.map((series) => {
    const canvas = new Canvas(pixelWidth, pixelHeight);

    if (series.y.length === 1) {
      const y = Math.max(
        0,
        pixelHeight -
          1 -
          Math.round(((series.y[0] ?? 0) / 100) * (pixelHeight - 1)),
      );
      canvas.set(0, y);
      return normalizeCanvasFrame(
        canvas.frame(),
        options.width,
        options.height,
      );
    }

    for (let index = 0; index < series.y.length - 1; index += 1) {
      const fromX = Math.round(
        (index / Math.max(1, series.y.length - 1)) * (pixelWidth - 1),
      );
      const toX = Math.round(
        ((index + 1) / Math.max(1, series.y.length - 1)) * (pixelWidth - 1),
      );
      const fromY = Math.max(
        0,
        pixelHeight -
          1 -
          Math.round(((series.y[index] ?? 0) / 100) * (pixelHeight - 1)),
      );
      const toY = Math.max(
        0,
        pixelHeight -
          1 -
          Math.round(((series.y[index + 1] ?? 0) / 100) * (pixelHeight - 1)),
      );
      strokeCanvasLine(canvas, fromX, fromY, toX, toY);
    }

    return normalizeCanvasFrame(canvas.frame(), options.width, options.height);
  });

  return Array.from({ length: options.height }, (_, rowIndex) => {
    let line = "";

    for (let columnIndex = 0; columnIndex < options.width; columnIndex += 1) {
      let painted = " ";

      for (
        let seriesIndex = frames.length - 1;
        seriesIndex >= 0;
        seriesIndex -= 1
      ) {
        const character = frames[seriesIndex]?.[rowIndex]?.[columnIndex] ?? " ";
        if (character !== " ") {
          const color =
            colorByName[options.series[seriesIndex]?.color ?? "white"];
          painted = (color ?? chalk.white)(character);
          break;
        }
      }

      line += painted;
    }

    return line;
  });
};

export const renderLegendLines = (options: {
  width: number;
  maxLines: number;
  entries: Array<{ color: string; label: string; swatch?: string }>;
}): string[] => {
  if (
    options.width <= 0 ||
    options.maxLines <= 0 ||
    options.entries.length === 0
  ) {
    return [];
  }

  const tokens = [
    chalk.gray(LEGEND_LABEL),
    ...options.entries.map((entry) => {
      const color = colorByName[entry.color] ?? chalk.white;
      return color(`${entry.swatch ?? "●"} ${entry.label}`);
    }),
  ];
  const lines: string[] = [];
  let current = "";

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] ?? "";

    if (current.length === 0) {
      current = clipAnsi(token, options.width);
      continue;
    }

    const candidate = `${current}${LEGEND_SEPARATOR}${token}`;
    if (visibleWidth(candidate) <= options.width) {
      current = candidate;
      continue;
    }

    if (lines.length === options.maxLines - 1) {
      lines.push(
        clipAnsi(
          [current, ...tokens.slice(index)].join(LEGEND_SEPARATOR),
          options.width,
        ),
      );
      return lines;
    }

    lines.push(current);
    current = clipAnsi(token, options.width);
  }

  if (current.length > 0 && lines.length < options.maxLines) {
    lines.push(current);
  }

  return lines;
};

export const renderSeriesChart = (options: {
  width: number;
  height: number;
  xAxisLabels?: string[];
  series: Array<{ color: string; y: number[] }>;
  legendEntries: Array<{ color: string; label: string; swatch?: string }>;
  maxLegendLines: number;
}): string[] => {
  const legendLines = renderLegendLines({
    width: options.width,
    maxLines: Math.max(0, Math.min(options.maxLegendLines, options.height - 3)),
    entries: options.legendEntries,
  });

  return [
    ...plotSeries({
      width: options.width,
      height: Math.max(3, options.height - legendLines.length),
      xAxisLabels: options.xAxisLabels,
      series: options.series,
    }),
    ...legendLines,
  ].slice(0, options.height);
};

const plotSeries = (options: {
  width: number;
  height: number;
  yAxisLabels?: number[];
  xAxisLabels?: string[];
  series: Array<{ color: string; y: number[] }>;
}): string[] => {
  const height = Math.max(4, options.height);
  const width = Math.max(12, options.width);
  const labelWidth = 6;
  const plotWidth = Math.max(4, width - labelWidth - 1);
  const plotHeight = Math.max(2, height - 2);
  const grid = renderDrawilleSeries({
    width: plotWidth,
    height: plotHeight,
    series: options.series,
  });

  const tickValues =
    options.yAxisLabels ??
    Array.from({ length: 5 }, (_, index) => {
      return Math.round((4 - index) * 25);
    });
  const tickRows = new Map<number, number>();
  for (const value of tickValues) {
    const row = plotHeight - 1 - Math.round((value / 100) * (plotHeight - 1));
    tickRows.set(row, value);
  }

  const lines = Array.from({ length: plotHeight }, (_, rowIndex) => {
    const label = tickRows.has(rowIndex)
      ? String(tickRows.get(rowIndex)).padStart(labelWidth - 1, " ")
      : " ".repeat(labelWidth - 1);
    return `${chalk.gray(label)} ${chalk.gray("│")}${grid[rowIndex] ?? ""}`;
  });

  const xLabelRow = Array.from({ length: plotWidth }, () => " ");
  const xLabels = options.xAxisLabels ?? [];
  const maxLabels = Math.min(
    xLabels.length,
    Math.max(2, Math.floor(plotWidth / 8)),
  );
  const step =
    maxLabels <= 1
      ? 1
      : Math.max(1, Math.floor((xLabels.length - 1) / (maxLabels - 1)));
  for (let index = 0; index < xLabels.length; index += step) {
    const x =
      xLabels.length <= 1
        ? 0
        : Math.round((index / (xLabels.length - 1)) * (plotWidth - 1));
    const label = xLabels[index] ?? "";
    for (
      let offset = 0;
      offset < label.length && x + offset < plotWidth;
      offset += 1
    ) {
      xLabelRow[x + offset] = label[offset] ?? " ";
    }
  }

  lines.push(
    `${" ".repeat(labelWidth - 1)} ${chalk.gray("└")}${chalk.gray("─".repeat(plotWidth))}`,
  );
  lines.push(`${" ".repeat(labelWidth + 1)}${chalk.gray(xLabelRow.join(""))}`);

  return lines.slice(0, height);
};
