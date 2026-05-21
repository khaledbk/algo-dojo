import {
  getDashboardMainRegionHeightRows,
  getDashboardSessionChartLayoutRows,
  getDashboardSidePaneSplitRows,
} from "@/app/dashboard/shared/layout";
import { shouldShowDashboardActivityLog } from "@/app/dashboard/shared/activityLogPolicy";
import { getMaxScrollOffset } from "@/app/ink/text";
import {
  MAIN_WIDTH_RATIO,
  CHART_TABLE_SCROLL_THRESHOLD,
  HEADER_HEIGHT,
  SYSTEM_STATS_HEIGHT,
  FOOTER_HEIGHT,
} from "@/app/dashboard/ink/constants";
import {
  buildLessonSourceLines,
  resolvePromptHeight,
} from "@/app/dashboard/ink/lessonLayout";
import { renderSideMetricsLines } from "@/app/dashboard/ink/charts";
import type { DashboardState, PromptState } from "@/app/dashboard/ink/types";
import {
  buildRightAlignedFrameTitle,
  resolveActiveMode,
  resolveSidePanePrompt,
} from "@/app/dashboard/ink/view-model/shared";

export const getSidePaneDetailsFrameHeight = (options: {
  height: number;
  auxiliaryPanel: DashboardState["auxiliaryPanel"];
  prompt: PromptState | null;
}): number => {
  if (options.auxiliaryPanel === null && options.prompt !== null) {
    const promptRows = Math.max(1, options.prompt.options?.minRows ?? 1);
    const promptHeight = Math.max(
      3,
      Math.min(promptRows + 2, Math.max(3, options.height - 4)),
    );

    return Math.max(1, options.height - promptHeight);
  }

  if (options.auxiliaryPanel !== null) {
    return getDashboardSidePaneSplitRows(options.height).mainHeight;
  }

  return options.height;
};

export const getSideMetricsView = (options: {
  state: DashboardState;
  width: number;
  height: number;
  prompt: PromptState | null;
  auxiliaryPanel: DashboardState["auxiliaryPanel"];
  showScrollIndicator: boolean;
}): {
  title: string;
  rawLines: string[];
  scroll: number;
  maxScroll: number;
} => {
  const rawLines = renderSideMetricsLines(
    options.state.sideMetrics,
    Math.max(1, options.width - 2),
  );
  const frameHeight = getSidePaneDetailsFrameHeight({
    height: options.height,
    auxiliaryPanel: options.auxiliaryPanel,
    prompt: options.prompt,
  });
  const maxScroll = getMaxScrollOffset({
    lines: rawLines,
    width: Math.max(1, options.width - 2),
    height: Math.max(1, frameHeight - 2),
    wrap: true,
  });

  return {
    title: options.showScrollIndicator
      ? buildRightAlignedFrameTitle({
          left: "Details",
          width: options.width,
          right: maxScroll > 0 ? "←/→ details" : undefined,
        })
      : "Details",
    rawLines,
    scroll: Math.max(0, Math.min(options.state.sidePaneScroll, maxScroll)),
    maxScroll,
  };
};

export type ChartTableView = {
  canScroll: boolean;
  maxOffset: number;
  rows: string[][];
  titleRight: string | undefined;
  visibleRowCount: number;
};

export const getChartTableView = (
  state: DashboardState,
  bodyHeight: number,
): ChartTableView => {
  if (state.session.chart === null) {
    return {
      canScroll: false,
      maxOffset: 0,
      rows: [],
      titleRight: undefined,
      visibleRowCount: 0,
    };
  }

  const chart = state.session.chart.chart;
  const tableHeight = Math.max(
    4,
    getDashboardSessionChartLayoutRows(
      bodyHeight + HEADER_HEIGHT + SYSTEM_STATS_HEIGHT + FOOTER_HEIGHT,
    ).midHeight,
  );
  const visibleRowCount = Math.max(3, tableHeight - 5);
  const maxOffset = Math.max(0, chart.table.rows.length - visibleRowCount);
  const offset = Math.max(
    0,
    Math.min(state.session.chart.tableOffset, maxOffset),
  );
  const end = Math.min(offset + visibleRowCount, chart.table.rows.length);

  return {
    canScroll:
      chart.table.rows.length > CHART_TABLE_SCROLL_THRESHOLD && maxOffset > 0,
    maxOffset,
    rows: chart.table.rows.slice(offset, end),
    titleRight:
      chart.table.rows.length > CHART_TABLE_SCROLL_THRESHOLD
        ? `${offset + 1}-${end}/${chart.table.rows.length} · ←/→ samples`
        : undefined,
    visibleRowCount,
  };
};

export const getLessonViewport = (options: {
  state: DashboardState;
  width: number;
  height: number;
}): {
  lines: string[];
  width: number;
  height: number;
  wrap: boolean;
  renderer: DashboardState["lessonRenderer"];
} | null => {
  const { state, width, height } = options;

  if (state.confirm !== null) {
    return null;
  }

  if (state.baseMode === "menu" && state.interaction?.kind === "menu") {
    return null;
  }

  const activeMode = resolveActiveMode(state);
  const showLog = shouldShowDashboardActivityLog({
    activeMode,
    activeLearningMode: state.activeLearningMode,
  });
  const mainWidth = Math.max(24, Math.floor(width * MAIN_WIDTH_RATIO));
  const paneWidth = Math.max(1, mainWidth - 2);

  if (state.baseMode === "chart" && state.session.chart !== null) {
    const layout = getDashboardSessionChartLayoutRows(height);
    return {
      lines: state.lessonLines,
      width: paneWidth,
      height: Math.max(1, layout.topHeight - 2),
      wrap: state.lessonRenderer !== "code",
      renderer: state.lessonRenderer,
    };
  }

  const topRegionHeight = getDashboardMainRegionHeightRows(height, showLog);
  const renderPromptInSidePane = resolveSidePanePrompt(state) !== null;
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

  return {
    lines: buildLessonSourceLines(state),
    width: paneWidth,
    height: Math.max(1, lessonHeight - 2),
    wrap: state.lessonRenderer !== "code",
    renderer: state.lessonRenderer,
  };
};

export const getSidePaneWidth = (screenWidth: number): number => {
  return Math.max(
    16,
    screenWidth - Math.max(24, Math.floor(screenWidth * MAIN_WIDTH_RATIO)),
  );
};

export const getTopRegionHeight = (
  state: DashboardState,
  screenHeight: number,
): number => {
  const showLog = shouldShowDashboardActivityLog({
    activeMode: resolveActiveMode(state),
    activeLearningMode: state.activeLearningMode,
  });

  return getDashboardMainRegionHeightRows(screenHeight, showLog);
};
