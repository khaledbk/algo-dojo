import chalk from "chalk";
import {
  fitLines,
  getMaxScrollOffset,
  padAnsi,
  wrapAnsiLine,
} from "@/app/ink/text";
import type { DashboardState, PromptState } from "@/app/dashboard/ink/types";

export const resolvePromptHeight = (
  prompt: PromptState | null,
  maxHeight: number,
): number => {
  if (prompt === null) {
    return 0;
  }

  const requestedRows = Math.max(1, prompt.options?.minRows ?? 1);
  return Math.max(3, Math.min(requestedRows + 2, Math.max(3, maxHeight)));
};

export const renderPromptValueLines = (
  prompt: PromptState,
  visibleRows: number,
): string[] => {
  if (prompt.submitted && prompt.options?.clearOnSubmit === true) {
    return prompt.options?.placeholder === undefined
      ? [""]
      : [chalk.gray(prompt.options.placeholder)];
  }

  const placeholder = prompt.options?.placeholder;
  const value =
    prompt.value.length > 0
      ? prompt.value
      : placeholder === undefined
        ? ""
        : chalk.gray(placeholder);
  const valueLines = value.length === 0 ? [""] : value.split("\n");

  if (valueLines.length <= visibleRows) {
    return valueLines;
  }

  return valueLines.slice(-visibleRows);
};

export const buildLessonSourceLines = (state: DashboardState): string[] => {
  return state.interaction?.kind === "prompt" &&
    state.interaction.options?.preserveMainText !== true
    ? [
        chalk.bold(state.interaction.prompt),
        "",
        chalk.gray("Type your answer below."),
        chalk.gray(
          state.interaction.options?.hint ??
            "Enter submit · Backspace delete · Ctrl-B back · Esc quit",
        ),
      ]
    : state.lessonLines;
};

export const expandCodeLessonLines = (
  lines: string[],
  width: number,
): string[] => {
  return lines.flatMap((line) => {
    if (line.length === 0) {
      return [line];
    }

    return wrapAnsiLine(line, width, { hard: true });
  });
};

export const renderLessonLines = (options: {
  lines: string[];
  width: number;
  height: number;
  scroll: number;
  renderer: DashboardState["lessonRenderer"];
}): string[] => {
  if (options.renderer !== "code") {
    return fitLines({
      lines: options.lines,
      width: options.width,
      height: options.height,
      scroll: options.scroll,
      wrap: true,
    });
  }

  const rendered = expandCodeLessonLines(options.lines, options.width);
  const maxScroll = Math.max(0, rendered.length - options.height);
  const scroll = Math.min(Math.max(0, options.scroll), maxScroll);
  const visible = rendered.slice(scroll, scroll + options.height);

  while (visible.length < options.height) {
    visible.push("");
  }

  return visible.map((line) => padAnsi(line, options.width));
};

export const getLessonMaxScrollOffset = (options: {
  lines: string[];
  width: number;
  height: number;
  renderer: DashboardState["lessonRenderer"];
}): number => {
  if (options.renderer !== "code") {
    return getMaxScrollOffset({
      lines: options.lines,
      width: options.width,
      height: options.height,
      wrap: true,
    });
  }

  const rendered = expandCodeLessonLines(options.lines, options.width);

  return Math.max(0, rendered.length - options.height);
};
