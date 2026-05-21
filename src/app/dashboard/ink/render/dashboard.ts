import chalk from "chalk";
import { buildDashboardFooterHint } from "@/app/dashboard/shared/navigationPolicy";
import {
  getDashboardMainRegionHeightRows,
  getDashboardMenuLayoutRows,
  getDashboardSessionChartLayoutRows,
  getDashboardSidePaneSplitRows,
} from "@/app/dashboard/shared/layout";
import { renderSystemStats } from "@/app/dashboard/shared/systemStats";
import { shouldShowDashboardActivityLog } from "@/app/dashboard/shared/activityLogPolicy";
import {
  renderBarChart,
  renderBenchmarkLineChart,
  renderComparisonLineChart,
  renderFooterBar,
  renderSideMetricsLines,
  renderTable,
} from "@/app/dashboard/ink/charts";
import {
  FOOTER_HEIGHT,
  HEADER_HEIGHT,
  MAIN_WIDTH_RATIO,
  SYSTEM_STATS_HEIGHT,
} from "@/app/dashboard/ink/constants";
import {
  buildLessonSourceLines,
  renderLessonLines,
  renderPromptValueLines,
  resolvePromptHeight,
} from "@/app/dashboard/ink/lessonLayout";
import {
  fitMenuPaneLines,
  renderMenuFocusLines,
  renderMenuListLines,
  resolveMenuListTitle,
} from "@/app/dashboard/ink/render/menu";
import {
  renderAuxiliaryLines,
  sliceBottom,
} from "@/app/dashboard/ink/render/common";
import {
  centerAnsi,
  fitLines,
  getMaxScrollOffset,
  joinColumns,
  makeFrame,
  padAnsi,
} from "@/app/ink/text";
import {
  buildRightAlignedFrameTitle,
  getChartTableView,
  getMenuDetailsView,
  getSideMetricsView,
  resolveActiveMode,
  resolveSidePanePrompt,
} from "@/app/dashboard/ink/view-model";
import type { DashboardState, PromptState } from "@/app/dashboard/ink/types";

const renderSideColumn = (options: {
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

const renderTopLevel = (
  state: DashboardState,
  width: number,
  height: number,
): string[] => {
  const activeMode = resolveActiveMode(state);
  const showLog = shouldShowDashboardActivityLog({
    activeMode,
    activeLearningMode: state.activeLearningMode,
  });
  const contentAreaHeight =
    height - HEADER_HEIGHT - SYSTEM_STATS_HEIGHT - FOOTER_HEIGHT;
  const topRegionHeight =
    state.baseMode === "chart"
      ? getDashboardMainRegionHeightRows(height, false)
      : getDashboardMainRegionHeightRows(height, showLog);
  const logHeight = Math.max(0, contentAreaHeight - topRegionHeight);
  const mainWidth = Math.max(24, Math.floor(width * MAIN_WIDTH_RATIO));
  const sideWidth = Math.max(16, width - mainWidth);

  if (state.confirm !== null) {
    const confirmChoices = [
      state.confirm.selectedIndex === 0
        ? chalk.bgBlue.white.bold(` ${state.confirm.cancelLabel} `)
        : ` ${state.confirm.cancelLabel} `,
      state.confirm.selectedIndex === 1
        ? chalk.bgBlue.white.bold(` ${state.confirm.confirmLabel} `)
        : ` ${state.confirm.confirmLabel} `,
    ];
    const confirmChoiceRow = confirmChoices.join("    ");
    const confirmWidth = Math.min(
      width,
      Math.max(32, Math.min(72, confirmChoiceRow.length + 10)),
    );
    const confirmInnerWidth = Math.max(1, confirmWidth - 2);
    const messageLines = fitLines({
      lines: [chalk.bold(state.confirm.message)],
      width: confirmInnerWidth,
      height: Math.max(1, contentAreaHeight - 5),
      wrap: true,
    }).filter((line, index, lines) => {
      return index < lines.length && line.trim().length > 0;
    });
    const confirmLines = [
      ...messageLines,
      "",
      centerAnsi(confirmChoiceRow, confirmInnerWidth),
    ];
    const sidePadding = Math.floor((width - confirmWidth) / 2);
    const pane = makeFrame({
      width: confirmWidth,
      height: Math.max(6, Math.min(contentAreaHeight, confirmLines.length + 2)),
      title: " Confirm ",
      borderColor: chalk.magenta,
      contentLines: confirmLines,
    }).map((line) => {
      return `${" ".repeat(Math.max(0, sidePadding))}${line}`;
    });

    const centered = Array.from({ length: contentAreaHeight }, (_, index) => {
      const topPadding = Math.floor((contentAreaHeight - pane.length) / 2);
      return pane[index - topPadding] ?? "";
    });

    return centered.map((line) => padAnsi(line, width));
  }

  if (state.baseMode === "menu" && state.interaction?.kind === "menu") {
    const menu = state.interaction;
    const layout = getDashboardMenuLayoutRows({
      screenHeight: height,
      sessionActive: state.session.active,
      showActivityLog: showLog,
      showFocusPane: true,
      expandedFocusPane: menu.navigation?.preserveSidePane === true,
    });
    const focusLines = fitMenuPaneLines({
      lines: renderMenuFocusLines(menu),
      width: Math.max(1, mainWidth - 2),
      height: Math.max(1, layout.mainHeight - 2),
      scroll: state.lessonScroll,
    });
    const menuDetailsView = getMenuDetailsView({
      menu,
      width: sideWidth,
      height: Math.max(1, topRegionHeight - 2),
      scroll: state.menuDetailsScroll,
    });
    const leftTop = makeFrame({
      width: mainWidth,
      height: layout.mainHeight,
      title: " Focus ",
      borderColor: chalk.green,
      contentLines: focusLines,
    });
    const leftBottom = makeFrame({
      width: mainWidth,
      height: layout.listHeight,
      title: resolveMenuListTitle(menu),
      borderColor: chalk.green,
      contentLines: renderMenuListLines(
        menu,
        Math.max(1, mainWidth - 2),
        Math.max(1, layout.listHeight - 2),
      ),
    });
    const leftGap = Array.from(
      {
        length: Math.max(
          0,
          topRegionHeight - leftTop.length - leftBottom.length,
        ),
      },
      () => " ".repeat(mainWidth),
    );
    const rightColumn =
      menu.navigation?.preserveSidePane === true
        ? renderSideColumn({
            width: sideWidth,
            height: topRegionHeight,
            sideMetricsLines: renderSideMetricsLines(
              state.sideMetrics,
              Math.max(1, sideWidth - 2),
            ),
            auxiliaryPanel: state.auxiliaryPanel,
            prompt: null,
          })
        : makeFrame({
            width: sideWidth,
            height: topRegionHeight,
            title: ` ${menuDetailsView.title} `,
            borderColor: chalk.yellow,
            wrap: false,
            contentLines: menuDetailsView.lines,
          });

    const topLines = joinColumns([
      { lines: [...leftTop, ...leftGap, ...leftBottom], width: mainWidth },
      { lines: rightColumn, width: sideWidth },
    ]);

    const logLines = showLog
      ? makeFrame({
          width,
          height: logHeight,
          title: " Activity log ",
          borderColor: chalk.magenta,
          contentLines: fitLines({
            lines: sliceBottom(
              state.logLines,
              Math.max(1, logHeight - 2),
              state.logScroll,
            ),
            width: Math.max(1, width - 2),
            height: Math.max(1, logHeight - 2),
            wrap: true,
          }),
        })
      : [];

    return [...topLines, ...logLines];
  }

  if (state.baseMode === "chart" && state.session.chart !== null) {
    const layout = getDashboardSessionChartLayoutRows(height);
    const promptHeight =
      state.interaction?.kind === "prompt"
        ? Math.min(
            resolvePromptHeight(
              state.interaction,
              Math.max(3, layout.midHeight - 4),
            ),
            Math.max(0, layout.midHeight - 4),
          )
        : 0;
    const barHeight = Math.max(4, layout.midHeight - promptHeight);
    const chartTableView = getChartTableView(state, contentAreaHeight);
    const lessonLines = renderLessonLines({
      lines: state.lessonLines,
      width: Math.max(1, mainWidth - 2),
      height: Math.max(1, layout.topHeight - 2),
      scroll: state.lessonScroll,
      renderer: state.lessonRenderer,
    });
    const topLeft = makeFrame({
      width: mainWidth,
      height: layout.topHeight,
      title: ` ${state.lessonTitle} `,
      borderColor: chalk.green,
      contentLines: lessonLines,
    });
    const topRight = makeFrame({
      width: sideWidth,
      height: layout.topHeight,
      title: ` ${state.session.chart.chart.title} `,
      borderColor: chalk.blue,
      wrap: false,
      contentLines:
        state.session.chart.kind === "benchmark"
          ? renderBenchmarkLineChart({
              chart: state.session.chart.chart,
              width: Math.max(1, sideWidth - 2),
              height: Math.max(1, layout.topHeight - 2),
            })
          : renderComparisonLineChart({
              chart: state.session.chart.chart,
              width: Math.max(1, sideWidth - 2),
              height: Math.max(1, layout.topHeight - 2),
            }),
    });
    const bottomLeft = makeFrame({
      width: mainWidth,
      height: barHeight,
      title:
        state.session.chart.kind === "benchmark"
          ? " Sample timings "
          : " Latest timings ",
      borderColor: chalk.blue,
      wrap: false,
      contentLines: renderBarChart({
        titles: state.session.chart.chart.bars.titles,
        data: state.session.chart.chart.bars.data,
        width: Math.max(1, mainWidth - 2),
        height: Math.max(1, barHeight - 2),
        color: "blue",
        legendEntries:
          state.session.chart.kind === "benchmark"
            ? [{ color: "blue", label: "measured ms per sample", swatch: "█" }]
            : [{ color: "blue", label: "latest measured ms", swatch: "█" }],
      }),
    });
    const promptLines =
      state.interaction?.kind === "prompt"
        ? makeFrame({
            width: mainWidth,
            height: promptHeight,
            title: ` ${state.interaction.options?.inputLabel ?? "Ai Assistant"} `,
            borderColor: chalk.magenta,
            contentLines: renderPromptValueLines(
              state.interaction,
              Math.max(1, promptHeight - 2),
            ),
          })
        : [];
    const bottomRight = makeFrame({
      width: sideWidth,
      height: layout.midHeight,
      title: buildRightAlignedFrameTitle({
        left: "Samples",
        width: sideWidth,
        right: chartTableView.titleRight,
      }),
      borderColor: chalk.yellow,
      wrap: false,
      contentLines: renderTable({
        headers: state.session.chart.chart.table.headers,
        rows: chartTableView.rows,
        width: Math.max(1, sideWidth - 2),
        height: Math.max(1, layout.midHeight - 2),
      }),
    });

    const leftLowerColumn =
      promptLines.length > 0 ? [...promptLines, ...bottomLeft] : bottomLeft;

    return [
      ...joinColumns([
        { lines: topLeft, width: mainWidth },
        { lines: topRight, width: sideWidth },
      ]),
      ...joinColumns([
        { lines: leftLowerColumn, width: mainWidth },
        { lines: bottomRight, width: sideWidth },
      ]),
    ];
  }

  const renderPromptInSidePane = resolveSidePanePrompt(state) !== null;
  const sidePanePrompt = resolveSidePanePrompt(state);
  const sideMetricsView = getSideMetricsView({
    state,
    width: sideWidth,
    height: topRegionHeight,
    prompt: sidePanePrompt,
    auxiliaryPanel: state.auxiliaryPanel,
    showScrollIndicator: true,
  });
  const promptHeight =
    state.interaction?.kind === "prompt"
      ? renderPromptInSidePane
        ? 0
        : resolvePromptHeight(
            state.interaction,
            Math.max(3, topRegionHeight - 4),
          )
      : 0;
  const lessonHeight = Math.max(4, topRegionHeight - promptHeight);
  const lessonLines = renderLessonLines({
    lines: buildLessonSourceLines(state),
    width: Math.max(1, mainWidth - 2),
    height: Math.max(1, lessonHeight - 2),
    scroll: state.lessonScroll,
    renderer: state.lessonRenderer,
  });

  const leftColumn = [
    ...makeFrame({
      width: mainWidth,
      height: lessonHeight,
      title: ` ${state.lessonTitle} `,
      borderColor: chalk.green,
      contentLines: lessonLines,
    }),
    ...(state.interaction?.kind === "prompt" && !renderPromptInSidePane
      ? makeFrame({
          width: mainWidth,
          height: promptHeight,
          title: ` ${state.interaction.options?.inputLabel ?? "Your answer"} `,
          borderColor: chalk.magenta,
          contentLines: renderPromptValueLines(
            state.interaction,
            Math.max(1, promptHeight - 2),
          ),
        })
      : []),
  ];

  const rightColumn = renderSideColumn({
    width: sideWidth,
    height: topRegionHeight,
    sideMetricsLines: sideMetricsView.rawLines,
    sideMetricsScroll: sideMetricsView.scroll,
    auxiliaryPanel: state.auxiliaryPanel,
    prompt: sidePanePrompt,
    title: sideMetricsView.title,
  });

  const contentLines = joinColumns([
    { lines: leftColumn, width: mainWidth },
    { lines: rightColumn, width: sideWidth },
  ]);
  const logLines = showLog
    ? makeFrame({
        width,
        height: logHeight,
        title: " Activity log ",
        borderColor: chalk.magenta,
        contentLines: fitLines({
          lines: sliceBottom(
            state.logLines,
            Math.max(1, logHeight - 2),
            state.logScroll,
          ),
          width: Math.max(1, width - 2),
          height: Math.max(1, logHeight - 2),
          wrap: true,
        }),
      })
    : [];

  return [...contentLines, ...logLines];
};

export const renderDashboard = (
  state: DashboardState,
  width: number,
  height: number,
): string => {
  if (width < 60 || height < 18) {
    return chalk.yellow(
      `Terminal too small for the Ink dashboard. Resize to at least 60x18. Current size: ${width}x${height}.`,
    );
  }

  const header = makeFrame({
    width,
    height: HEADER_HEIGHT,
    title: " Playground ",
    borderColor: chalk.cyan,
    contentLines: [chalk.bold.green(state.breadcrumb.join("  ›  "))],
  });
  const body = renderTopLevel(state, width, height);
  const stats = makeFrame({
    width,
    height: SYSTEM_STATS_HEIGHT,
    title: " Live system ",
    borderColor: chalk.cyan,
    contentLines: [
      renderSystemStats(state.systemSnapshot, {
        width: Math.max(1, width - 2),
      }),
    ],
  });
  const chartTableView =
    state.session.chart === null
      ? { canScroll: false }
      : getChartTableView(
          state,
          height - HEADER_HEIGHT - SYSTEM_STATS_HEIGHT - FOOTER_HEIGHT,
        );
  const showActivityLog = shouldShowDashboardActivityLog({
    activeMode: resolveActiveMode(state),
    activeLearningMode: state.activeLearningMode,
  });
  const sidePaneView =
    state.confirm !== null ||
    state.baseMode === "menu" ||
    state.baseMode === "chart"
      ? null
      : getSideMetricsView({
          state,
          width: Math.max(
            16,
            width - Math.max(24, Math.floor(width * MAIN_WIDTH_RATIO)),
          ),
          height: getDashboardMainRegionHeightRows(height, showActivityLog),
          prompt: resolveSidePanePrompt(state),
          auxiliaryPanel: state.auxiliaryPanel,
          showScrollIndicator: false,
        });
  const footer = renderFooterBar(
    buildDashboardFooterHint(
      state.confirm !== null
        ? { kind: "confirm", width }
        : state.interaction?.kind === "menu"
          ? {
              kind: "menu",
              width,
              canBack: state.interaction.navigation?.backLabel !== undefined,
              canScrollLog: showActivityLog,
              canScrollDetails:
                getMenuDetailsView({
                  menu: state.interaction,
                  width: Math.max(
                    16,
                    width - Math.max(24, Math.floor(width * MAIN_WIDTH_RATIO)),
                  ),
                  height: Math.max(
                    1,
                    getDashboardMainRegionHeightRows(height, showActivityLog) -
                      2,
                  ),
                  scroll: state.menuDetailsScroll,
                }).maxScroll > 0,
            }
          : state.interaction?.kind === "prompt"
            ? state.interaction.options?.promptStyle === "assistant"
              ? {
                  kind: "assistantPrompt",
                  width,
                  canScrollRead:
                    state.interaction.options?.scrollMainTextWithArrows ===
                    true,
                  canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
                  canScrollLog: showActivityLog,
                }
              : {
                  kind: "prompt",
                  width,
                  multiline: state.interaction.options?.multiline === true,
                  canScrollRead:
                    state.interaction.options?.scrollMainTextWithArrows ===
                    true,
                  canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
                  canScrollLog: showActivityLog,
                }
            : state.interaction?.kind === "benchmarkNext"
              ? {
                  kind: "benchmarkNext",
                  width,
                  canScrollRead: true,
                  canScrollDetails: false,
                  canScrollLog: false,
                }
              : state.interaction?.kind === "continue" ||
                  state.baseMode === "chart"
                ? {
                    kind: "results",
                    width,
                    canScrollRead: true,
                    canScrollDetails:
                      state.baseMode === "chart"
                        ? false
                        : (sidePaneView?.maxScroll ?? 0) > 0,
                    canScrollLog: false,
                    canScrollTable: chartTableView.canScroll,
                  }
                : {
                    kind: "lesson",
                    width,
                    canScrollRead: true,
                    canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
                    canScrollLog: showActivityLog,
                  },
    ),
    width,
  );

  return [...header, ...body, ...stats, footer].join("\n");
};
