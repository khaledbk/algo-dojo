import chalk from "chalk";
import { getDashboardSessionChartLayoutRows } from "@/app/dashboard/shared/layout";
import {
  renderBarChart,
  renderBenchmarkLineChart,
  renderComparisonLineChart,
  renderTable,
} from "@/app/dashboard/ink/charts";
import {
  renderPromptValueLines,
  renderLessonLines,
  resolvePromptHeight,
} from "@/app/dashboard/ink/lessonLayout";
import { joinColumns, makeFrame } from "@/app/ink/text";
import {
  buildRightAlignedFrameTitle,
  getChartTableView,
} from "@/app/dashboard/ink/view-model";
import type { DashboardState } from "@/app/dashboard/ink/types";

export const renderChartScreen = (options: {
  state: DashboardState;
  contentAreaHeight: number;
  height: number;
  mainWidth: number;
  sideWidth: number;
}): string[] => {
  if (
    options.state.baseMode !== "chart" ||
    options.state.session.chart === null
  ) {
    return [];
  }

  const layout = getDashboardSessionChartLayoutRows(options.height);
  const promptHeight =
    options.state.interaction?.kind === "prompt"
      ? Math.min(
          resolvePromptHeight(
            options.state.interaction,
            Math.max(3, layout.midHeight - 4),
          ),
          Math.max(0, layout.midHeight - 4),
        )
      : 0;
  const barHeight = Math.max(4, layout.midHeight - promptHeight);
  const chartTableView = getChartTableView(
    options.state,
    options.contentAreaHeight,
  );
  const lessonLines = renderLessonLines({
    lines: options.state.lessonLines,
    width: Math.max(1, options.mainWidth - 2),
    height: Math.max(1, layout.topHeight - 2),
    scroll: options.state.lessonScroll,
    renderer: options.state.lessonRenderer,
  });
  const topLeft = makeFrame({
    width: options.mainWidth,
    height: layout.topHeight,
    title: ` ${options.state.lessonTitle} `,
    borderColor: chalk.green,
    contentLines: lessonLines,
  });
  const topRight = makeFrame({
    width: options.sideWidth,
    height: layout.topHeight,
    title: ` ${options.state.session.chart.chart.title} `,
    borderColor: chalk.blue,
    wrap: false,
    contentLines:
      options.state.session.chart.kind === "benchmark"
        ? renderBenchmarkLineChart({
            chart: options.state.session.chart.chart,
            width: Math.max(1, options.sideWidth - 2),
            height: Math.max(1, layout.topHeight - 2),
          })
        : renderComparisonLineChart({
            chart: options.state.session.chart.chart,
            width: Math.max(1, options.sideWidth - 2),
            height: Math.max(1, layout.topHeight - 2),
          }),
  });
  const bottomLeft = makeFrame({
    width: options.mainWidth,
    height: barHeight,
    title:
      options.state.session.chart.kind === "benchmark"
        ? " Sample timings "
        : " Latest timings ",
    borderColor: chalk.blue,
    wrap: false,
    contentLines: renderBarChart({
      titles: options.state.session.chart.chart.bars.titles,
      data: options.state.session.chart.chart.bars.data,
      width: Math.max(1, options.mainWidth - 2),
      height: Math.max(1, barHeight - 2),
      color: "blue",
      legendEntries:
        options.state.session.chart.kind === "benchmark"
          ? [{ color: "blue", label: "measured ms per sample", swatch: "█" }]
          : [{ color: "blue", label: "latest measured ms", swatch: "█" }],
    }),
  });
  const promptLines =
    options.state.interaction?.kind === "prompt"
      ? makeFrame({
          width: options.mainWidth,
          height: promptHeight,
          title: ` ${options.state.interaction.options?.inputLabel ?? "Ai Assistant"} `,
          borderColor: chalk.magenta,
          contentLines: renderPromptValueLines(
            options.state.interaction,
            Math.max(1, promptHeight - 2),
          ),
        })
      : [];
  const bottomRight = makeFrame({
    width: options.sideWidth,
    height: layout.midHeight,
    title: buildRightAlignedFrameTitle({
      left: "Samples",
      width: options.sideWidth,
      right: chartTableView.titleRight,
    }),
    borderColor: chalk.yellow,
    wrap: false,
    contentLines: renderTable({
      headers: options.state.session.chart.chart.table.headers,
      rows: chartTableView.rows,
      width: Math.max(1, options.sideWidth - 2),
      height: Math.max(1, layout.midHeight - 2),
    }),
  });

  return [
    ...joinColumns([
      { lines: topLeft, width: options.mainWidth },
      { lines: topRight, width: options.sideWidth },
    ]),
    ...joinColumns([
      {
        lines:
          promptLines.length > 0 ? [...promptLines, ...bottomLeft] : bottomLeft,
        width: options.mainWidth,
      },
      { lines: bottomRight, width: options.sideWidth },
    ]),
  ];
};
