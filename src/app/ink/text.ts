import chalk from "chalk";
import sliceAnsi from "slice-ansi";
import stringWidth from "string-width";
import stripAnsi from "strip-ansi";
import wrapAnsi from "wrap-ansi";

type StyleToken = {
  name: string;
  sgr: string;
};

const TAG_TO_SGR: Record<string, string> = {
  bold: "\u001B[1m",
  underline: "\u001B[4m",
  "black-fg": "\u001B[30m",
  "red-fg": "\u001B[31m",
  "green-fg": "\u001B[32m",
  "yellow-fg": "\u001B[33m",
  "blue-fg": "\u001B[34m",
  "magenta-fg": "\u001B[35m",
  "cyan-fg": "\u001B[36m",
  "white-fg": "\u001B[37m",
  "gray-fg": "\u001B[90m",
  "black-bg": "\u001B[40m",
  "red-bg": "\u001B[41m",
  "green-bg": "\u001B[42m",
  "yellow-bg": "\u001B[43m",
  "blue-bg": "\u001B[44m",
  "magenta-bg": "\u001B[45m",
  "cyan-bg": "\u001B[46m",
  "white-bg": "\u001B[47m",
  "gray-bg": "\u001B[100m",
};

const DASHBOARD_MARKUP_PATTERN = /\{[^}]+\}/g;

const rebuildStyles = (stack: StyleToken[]): string => {
  return `\u001B[0m${stack.map((token) => token.sgr).join("")}`;
};

export const dashboardMarkupToAnsi = (value: string): string => {
  if (!value.includes("{")) {
    return value;
  }

  const out: string[] = [];
  const stack: StyleToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  DASHBOARD_MARKUP_PATTERN.lastIndex = 0;
  while ((match = DASHBOARD_MARKUP_PATTERN.exec(value)) !== null) {
    if (match.index > lastIndex) {
      out.push(value.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token === "{open}") {
      out.push("{");
    } else if (token === "{close}") {
      out.push("}");
    } else if (token === "{/}") {
      stack.pop();
      out.push(rebuildStyles(stack));
    } else if (token.startsWith("{/")) {
      const name = token.slice(2, -1);
      let index = -1;
      for (let cursor = stack.length - 1; cursor >= 0; cursor -= 1) {
        if (stack[cursor]?.name === name) {
          index = cursor;
          break;
        }
      }
      if (index >= 0) {
        stack.splice(index, 1);
      }
      out.push(rebuildStyles(stack));
    } else {
      const name = token.slice(1, -1);
      const sgr = TAG_TO_SGR[name];
      if (sgr !== undefined) {
        stack.push({ name, sgr });
        out.push(rebuildStyles(stack));
      } else {
        out.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < value.length) {
    out.push(value.slice(lastIndex));
  }

  if (stack.length > 0) {
    out.push("\u001B[0m");
  }

  return out.join("");
};

export const visibleWidth = (value: string): number => {
  return stringWidth(stripAnsi(dashboardMarkupToAnsi(value)));
};

export const clipAnsi = (value: string, width: number): string => {
  if (width <= 0) {
    return "";
  }

  const ansi = dashboardMarkupToAnsi(value);
  if (stringWidth(stripAnsi(ansi)) <= width) {
    return ansi;
  }

  if (width === 1) {
    return sliceAnsi(ansi, 0, width);
  }

  return `${sliceAnsi(ansi, 0, width - 1)}${chalk.gray("…")}`;
};

export const padAnsi = (value: string, width: number): string => {
  const ansi = dashboardMarkupToAnsi(value);
  const lineWidth = stringWidth(stripAnsi(ansi));
  if (lineWidth > width) {
    return clipAnsi(ansi, width);
  }

  return `${ansi}${" ".repeat(width - lineWidth)}`;
};

export const centerAnsi = (value: string, width: number): string => {
  const ansi = dashboardMarkupToAnsi(value);
  const lineWidth = stringWidth(stripAnsi(ansi));

  if (lineWidth >= width) {
    return clipAnsi(ansi, width);
  }

  const totalPadding = width - lineWidth;
  const leftPadding = Math.floor(totalPadding / 2);
  const rightPadding = totalPadding - leftPadding;

  return `${" ".repeat(leftPadding)}${ansi}${" ".repeat(rightPadding)}`;
};

export const wrapAnsiLine = (
  value: string,
  width: number,
  options?: { hard?: boolean },
): string[] => {
  if (width <= 0) {
    return [];
  }

  const ansi = dashboardMarkupToAnsi(value);
  if (ansi.length === 0) {
    return [""];
  }

  return wrapAnsi(ansi, width, {
    hard: options?.hard ?? false,
    trim: false,
    wordWrap: !options?.hard,
  }).split("\n");
};

const renderScrollableLines = (options: {
  lines: string[];
  width: number;
  wrap?: boolean;
}): string[] => {
  return options.lines.flatMap((line) => {
    if (options.wrap === false) {
      return [clipAnsi(line, options.width)];
    }

    return wrapAnsiLine(line, options.width);
  });
};

export const getMaxScrollOffset = (options: {
  lines: string[];
  width: number;
  height: number;
  wrap?: boolean;
}): number => {
  if (options.height <= 0) {
    return 0;
  }

  const rendered = renderScrollableLines(options);
  return Math.max(0, rendered.length - options.height);
};

export const fitLines = (options: {
  lines: string[];
  width: number;
  height: number;
  scroll?: number;
  wrap?: boolean;
}): string[] => {
  const rendered = renderScrollableLines(options);
  const scroll = Math.min(
    Math.max(0, options.scroll ?? 0),
    getMaxScrollOffset(options),
  );
  const visible = rendered.slice(scroll, scroll + options.height);

  while (visible.length < options.height) {
    visible.push("");
  }

  return visible.map((line) => padAnsi(line, options.width));
};

export const horizontalRule = (
  width: number,
  color: (value: string) => string = chalk.cyan,
): string => {
  return color("─".repeat(Math.max(0, width)));
};

export const joinColumns = (
  columns: Array<{ lines: string[]; width: number }>,
): string[] => {
  const height = Math.max(...columns.map((column) => column.lines.length), 0);

  return Array.from({ length: height }, (_, rowIndex) => {
    return columns
      .map((column) => {
        return padAnsi(column.lines[rowIndex] ?? "", column.width);
      })
      .join("");
  });
};

export const makeFrame = (options: {
  width: number;
  height: number;
  title?: string;
  borderColor?: (value: string) => string;
  contentLines?: string[];
  wrap?: boolean;
  scroll?: number;
}): string[] => {
  const width = Math.max(2, options.width);
  const height = Math.max(2, options.height);
  const innerWidth = Math.max(0, width - 2);
  const innerHeight = Math.max(0, height - 2);
  const borderColor = options.borderColor ?? ((value: string) => value);
  const title = options.title?.trim();
  const titleText =
    title === undefined || title.length === 0
      ? ""
      : ` ${stripAnsi(dashboardMarkupToAnsi(title)).slice(0, Math.max(innerWidth - 2, 0))} `;
  const topFill = Math.max(0, innerWidth - stringWidth(titleText));
  const top = borderColor(`┌${titleText}${"─".repeat(topFill)}┐`);
  const bottom = borderColor(`└${"─".repeat(innerWidth)}┘`);
  const content = fitLines({
    lines: options.contentLines ?? [],
    width: innerWidth,
    height: innerHeight,
    scroll: options.scroll,
    wrap: options.wrap,
  }).map((line) => {
    return `${borderColor("│")}${line}${borderColor("│")}`;
  });

  return [top, ...content, bottom];
};
