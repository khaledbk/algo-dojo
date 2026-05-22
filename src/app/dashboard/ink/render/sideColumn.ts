import chalk from "chalk";
import { getDashboardSidePaneSplitRows } from "@/app/dashboard/shared/layout";
import { renderPromptValueLines } from "@/app/dashboard/ink/lessonLayout";
import { renderAuxiliaryLines } from "@/app/dashboard/ink/render/common";
import { fitLines, getMaxScrollOffset, makeFrame } from "@/app/ink/text";
import type { DashboardState, PromptState } from "@/app/dashboard/ink/types";

export const renderSideColumn = (options: {
  height: number;
  width: number;
  sideMetricsLines: string[];
  sideMetricsScroll?: number;
  auxiliaryPanel: DashboardState["auxiliaryPanel"];
  prompt: PromptState | null;
  title?: string;
}): string[] => {
  if (options.auxiliaryPanel === null && options.prompt !== null) {
    const promptRows = Math.max(1, options.prompt.options?.minRows ?? 1);
    const auxHeight = Math.max(
      3,
      Math.min(promptRows + 2, Math.max(3, options.height - 4)),
    );
    const mainHeight = Math.max(1, options.height - auxHeight);

    return [
      ...makeFrame({
        width: options.width,
        height: mainHeight,
        title: options.title ?? " Details ",
        borderColor: chalk.yellow,
        contentLines: options.sideMetricsLines,
        scroll: options.sideMetricsScroll,
      }),
      ...makeFrame({
        width: options.width,
        height: auxHeight,
        title: ` ${options.prompt.options?.inputLabel ?? "Input"} `,
        borderColor: chalk.magenta,
        contentLines: renderPromptValueLines(
          options.prompt,
          Math.max(1, auxHeight - 2),
        ),
      }),
    ];
  }

  if (options.auxiliaryPanel !== null) {
    const split = getDashboardSidePaneSplitRows(options.height);
    const auxiliaryHeight = Math.max(1, split.auxHeight - 2);
    const auxiliaryWidth = Math.max(1, options.width - 2);
    let auxiliaryLines = renderAuxiliaryLines(options.auxiliaryPanel);

    if (options.prompt !== null) {
      const promptRows = Math.max(
        1,
        Math.min(
          Math.max(1, options.prompt.options?.minRows ?? 1),
          Math.max(1, auxiliaryHeight - 2),
        ),
      );
      const transcriptHeight = Math.max(0, auxiliaryHeight - promptRows - 1);
      const transcriptScroll = getMaxScrollOffset({
        lines: auxiliaryLines,
        width: auxiliaryWidth,
        height: transcriptHeight,
        wrap: true,
      });

      auxiliaryLines = [
        ...fitLines({
          lines: auxiliaryLines,
          width: auxiliaryWidth,
          height: transcriptHeight,
          wrap: true,
          scroll: transcriptScroll,
        }),
        chalk.magenta("─".repeat(auxiliaryWidth)),
        ...renderPromptValueLines(options.prompt, promptRows),
      ];
    }

    return [
      ...makeFrame({
        width: options.width,
        height: split.mainHeight,
        title: options.title ?? " Details ",
        borderColor: chalk.yellow,
        contentLines: options.sideMetricsLines,
        scroll: options.sideMetricsScroll,
      }),
      ...makeFrame({
        width: options.width,
        height: split.auxHeight,
        title: ` ${options.auxiliaryPanel.title} `,
        borderColor:
          {
            red: chalk.red,
            green: chalk.green,
            yellow: chalk.yellow,
            blue: chalk.blue,
            magenta: chalk.magenta,
            cyan: chalk.cyan,
          }[options.auxiliaryPanel.tone ?? "cyan"] ?? chalk.cyan,
        contentLines: auxiliaryLines,
      }),
    ];
  }

  return makeFrame({
    width: options.width,
    height: options.height,
    title: options.title ?? " Details ",
    borderColor: chalk.yellow,
    contentLines: options.sideMetricsLines,
    scroll: options.sideMetricsScroll,
  });
};
