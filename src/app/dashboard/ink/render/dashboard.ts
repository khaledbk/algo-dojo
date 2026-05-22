import chalk from "chalk";
import { buildDashboardFooterHint } from "@/app/dashboard/shared/navigationPolicy";
import { getDashboardMainRegionHeightRows } from "@/app/dashboard/shared/layout";
import { renderSystemStats } from "@/app/dashboard/shared/systemStats";
import { shouldShowDashboardActivityLog } from "@/app/dashboard/shared/activityLogPolicy";
import { renderFooterBar } from "@/app/dashboard/ink/charts";
import {
  FOOTER_HEIGHT,
  HEADER_HEIGHT,
  MAIN_WIDTH_RATIO,
  SYSTEM_STATS_HEIGHT,
} from "@/app/dashboard/ink/constants";
import { renderConfirmScreen } from "@/app/dashboard/ink/render/confirm";
import { renderMenuScreen } from "@/app/dashboard/ink/render/menuScreen";
import { renderChartScreen } from "@/app/dashboard/ink/render/chartScreen";
import { renderLessonScreen } from "@/app/dashboard/ink/render/lessonScreen";
import { sliceBottom } from "@/app/dashboard/ink/render/common";
import { fitLines, makeFrame } from "@/app/ink/text";
import {
  getChartTableView,
  getMenuDetailsView,
  getSideMetricsView,
  resolveActiveMode,
  resolveSidePanePrompt,
} from "@/app/dashboard/ink/view-model";
import type { DashboardState } from "@/app/dashboard/ink/types";

const renderActivityLog = (options: {
  state: DashboardState;
  width: number;
  height: number;
}): string[] => {
  if (options.height <= 0) {
    return [];
  }

  return makeFrame({
    width: options.width,
    height: options.height,
    title: " Activity log ",
    borderColor: chalk.magenta,
    contentLines: fitLines({
      lines: sliceBottom(
        options.state.logLines,
        Math.max(1, options.height - 2),
        options.state.logScroll,
      ),
      width: Math.max(1, options.width - 2),
      height: Math.max(1, options.height - 2),
      wrap: true,
    }),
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
    return renderConfirmScreen(state, width, contentAreaHeight);
  }

  if (state.baseMode === "menu" && state.interaction?.kind === "menu") {
    return [
      ...renderMenuScreen({
        state,
        width,
        height,
        topRegionHeight,
        mainWidth,
        sideWidth,
        showLog,
      }),
      ...renderActivityLog({
        state,
        width,
        height: showLog ? logHeight : 0,
      }),
    ];
  }

  if (state.baseMode === "chart" && state.session.chart !== null) {
    return renderChartScreen({
      state,
      contentAreaHeight,
      height,
      mainWidth,
      sideWidth,
    });
  }

  return [
    ...renderLessonScreen({
      state,
      topRegionHeight,
      mainWidth,
      sideWidth,
    }),
    ...renderActivityLog({
      state,
      width,
      height: showLog ? logHeight : 0,
    }),
  ];
};

const buildFooterHintOptions = (
  state: DashboardState,
  width: number,
  height: number,
) => {
  const showActivityLog = shouldShowDashboardActivityLog({
    activeMode: resolveActiveMode(state),
    activeLearningMode: state.activeLearningMode,
  });
  const topRegionHeight = getDashboardMainRegionHeightRows(
    height,
    showActivityLog,
  );
  const sideWidth = Math.max(
    16,
    width - Math.max(24, Math.floor(width * MAIN_WIDTH_RATIO)),
  );
  const chartTableView =
    state.session.chart === null
      ? { canScroll: false }
      : getChartTableView(
          state,
          height - HEADER_HEIGHT - SYSTEM_STATS_HEIGHT - FOOTER_HEIGHT,
        );
  const sidePaneView =
    state.confirm !== null ||
    state.baseMode === "menu" ||
    state.baseMode === "chart"
      ? null
      : getSideMetricsView({
          state,
          width: sideWidth,
          height: topRegionHeight,
          prompt: resolveSidePanePrompt(state),
          auxiliaryPanel: state.auxiliaryPanel,
          showScrollIndicator: false,
        });

  if (state.confirm !== null) {
    return { kind: "confirm", width } as const;
  }

  if (state.interaction?.kind === "menu") {
    return {
      kind: "menu",
      width,
      canBack: state.interaction.navigation?.backLabel !== undefined,
      canScrollLog: showActivityLog,
      canScrollDetails:
        getMenuDetailsView({
          menu: state.interaction,
          width: sideWidth,
          height: Math.max(1, topRegionHeight - 2),
          scroll: state.menuDetailsScroll,
        }).maxScroll > 0,
    } as const;
  }

  if (state.interaction?.kind === "prompt") {
    if (state.interaction.options?.promptStyle === "assistant") {
      return {
        kind: "assistantPrompt",
        width,
        canScrollRead:
          state.interaction.options?.scrollMainTextWithArrows === true,
        canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
        canScrollLog: showActivityLog,
      } as const;
    }

    return {
      kind: "prompt",
      width,
      multiline: state.interaction.options?.multiline === true,
      canScrollRead:
        state.interaction.options?.scrollMainTextWithArrows === true,
      canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
      canScrollLog: showActivityLog,
    } as const;
  }

  if (state.interaction?.kind === "benchmarkNext") {
    return {
      kind: "benchmarkNext",
      width,
      canScrollRead: true,
      canScrollDetails: false,
      canScrollLog: false,
    } as const;
  }

  if (state.interaction?.kind === "continue" || state.baseMode === "chart") {
    return {
      kind: "results",
      width,
      canScrollRead: true,
      canScrollDetails:
        state.baseMode === "chart" ? false : (sidePaneView?.maxScroll ?? 0) > 0,
      canScrollLog: false,
      canScrollTable:
        state.baseMode === "chart"
          ? getChartTableView(
              state,
              height - HEADER_HEIGHT - SYSTEM_STATS_HEIGHT - FOOTER_HEIGHT,
            ).canScroll
          : chartTableView.canScroll,
    } as const;
  }

  return {
    kind: "lesson",
    width,
    canScrollRead: true,
    canScrollDetails: (sidePaneView?.maxScroll ?? 0) > 0,
    canScrollLog: showActivityLog,
  } as const;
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
  const footer = renderFooterBar(
    buildDashboardFooterHint(buildFooterHintOptions(state, width, height)),
    width,
  );

  return [...header, ...body, ...stats, footer].join("\n");
};
