import chalk from "chalk";
import {
  renderLessonLines,
  resolvePromptHeight,
  buildLessonSourceLines,
} from "@/app/dashboard/ink/lessonLayout";
import { joinColumns, makeFrame } from "@/app/ink/text";
import {
  getSideMetricsView,
  resolveSidePanePrompt,
} from "@/app/dashboard/ink/view-model";
import { renderPromptValueLines } from "@/app/dashboard/ink/lessonLayout";
import type { DashboardState } from "@/app/dashboard/ink/types";
import { renderSideColumn } from "@/app/dashboard/ink/render/sideColumn";

export const renderLessonScreen = (options: {
  state: DashboardState;
  topRegionHeight: number;
  mainWidth: number;
  sideWidth: number;
}): string[] => {
  const renderPromptInSidePane = resolveSidePanePrompt(options.state) !== null;
  const sidePanePrompt = resolveSidePanePrompt(options.state);
  const sideMetricsView = getSideMetricsView({
    state: options.state,
    width: options.sideWidth,
    height: options.topRegionHeight,
    prompt: sidePanePrompt,
    auxiliaryPanel: options.state.auxiliaryPanel,
    showScrollIndicator: true,
  });
  const promptHeight =
    options.state.interaction?.kind === "prompt"
      ? renderPromptInSidePane
        ? 0
        : resolvePromptHeight(
            options.state.interaction,
            Math.max(3, options.topRegionHeight - 4),
          )
      : 0;
  const lessonHeight = Math.max(4, options.topRegionHeight - promptHeight);
  const lessonLines = renderLessonLines({
    lines: buildLessonSourceLines(options.state),
    width: Math.max(1, options.mainWidth - 2),
    height: Math.max(1, lessonHeight - 2),
    scroll: options.state.lessonScroll,
    renderer: options.state.lessonRenderer,
  });

  const leftColumn = [
    ...makeFrame({
      width: options.mainWidth,
      height: lessonHeight,
      title: ` ${options.state.lessonTitle} `,
      borderColor: chalk.green,
      contentLines: lessonLines,
    }),
    ...(options.state.interaction?.kind === "prompt" && !renderPromptInSidePane
      ? makeFrame({
          width: options.mainWidth,
          height: promptHeight,
          title: ` ${options.state.interaction.options?.inputLabel ?? "Your answer"} `,
          borderColor: chalk.magenta,
          contentLines: renderPromptValueLines(
            options.state.interaction,
            Math.max(1, promptHeight - 2),
          ),
        })
      : []),
  ];

  const rightColumn = renderSideColumn({
    width: options.sideWidth,
    height: options.topRegionHeight,
    sideMetricsLines: sideMetricsView.rawLines,
    sideMetricsScroll: sideMetricsView.scroll,
    auxiliaryPanel: options.state.auxiliaryPanel,
    prompt: sidePanePrompt,
    title: sideMetricsView.title,
  });

  return joinColumns([
    { lines: leftColumn, width: options.mainWidth },
    { lines: rightColumn, width: options.sideWidth },
  ]);
};
