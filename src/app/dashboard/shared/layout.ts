export const DASHBOARD_CONFIRM_MESSAGE_TOP = "34%";
export const DASHBOARD_CONFIRM_MESSAGE_HEIGHT = 6;
export const DASHBOARD_CONFIRM_CHOICES_TOP = "49%";
export const DASHBOARD_CONFIRM_CHOICES_HEIGHT = 4;
export const DASHBOARD_CONFIRM_CHOICES_MIN_WIDTH = 18;
export const DASHBOARD_CONFIRM_CHOICE_HORIZONTAL_PADDING = 4;
export const DASHBOARD_CONFIRM_CHOICES_GAP = 4;
export const DASHBOARD_HEADER_HEIGHT = 3;

export const DASHBOARD_LOG_TOP = "68%";
export const DASHBOARD_SYSTEM_STATS_BOTTOM = 1;
export const DASHBOARD_SYSTEM_STATS_HEIGHT = 3;
export const DASHBOARD_LOG_BOTTOM =
  DASHBOARD_SYSTEM_STATS_BOTTOM + DASHBOARD_SYSTEM_STATS_HEIGHT;
export const DASHBOARD_CHART_BORDER_COLOR = "blue";
export const DASHBOARD_MAIN_REGION_WIDTH = "60%";
export const DASHBOARD_MAIN_REGION_HEIGHT = "80%";
export const DASHBOARD_MAIN_REGION_COMPACT_HEIGHT = "65%";
export const DASHBOARD_PROMPT_DEFAULT_TOP = "70%";
export const DASHBOARD_PROMPT_DEFAULT_HEIGHT = 3;
export const DASHBOARD_SESSION_TOP_HEIGHT = "63%";
export const DASHBOARD_SESSION_PROMPT_TOP = "48%";
export const DASHBOARD_SESSION_MID_TOP = "68%";
export const DASHBOARD_SESSION_MID_HEIGHT = "28%";
export const DASHBOARD_SESSION_LEFT_WIDTH = "60%";
export const DASHBOARD_SESSION_RIGHT_LEFT = "60%";
export const DASHBOARD_SESSION_RIGHT_WIDTH = "40%";
export const DASHBOARD_SESSION_MENU_CONTEXT_HEIGHT = "12%";
export const DASHBOARD_SESSION_MENU_LIST_TOP = "15%";
export const DASHBOARD_SESSION_MENU_LIST_HEIGHT = "43%";
export const DASHBOARD_PROMPT_MULTILINE_MIN_ROWS = 5;
export const DASHBOARD_PROMPT_MULTILINE_MAX_HEIGHT = 9;
export const DASHBOARD_PROMPT_MIN_QUESTION_HEIGHT = 5;
export const DASHBOARD_MENU_CONTEXT_HEIGHT = "22%";
export const DASHBOARD_MENU_CONTEXT_COMPACT_HEIGHT = "18%";
export const DASHBOARD_MENU_LIST_TOP = "25%";
export const DASHBOARD_MENU_LIST_COMPACT_TOP = "21%";
export const DASHBOARD_MENU_LIST_HEIGHT = "55%";
export const DASHBOARD_MENU_LIST_COMPACT_HEIGHT = "45%";
export const DASHBOARD_SIDE_REGION_LEFT = "60%";
export const DASHBOARD_SIDE_REGION_WIDTH = "40%";
export const DASHBOARD_SIDE_REGION_HEIGHT = "80%";
export const DASHBOARD_SIDE_REGION_COMPACT_HEIGHT = "65%";
export const DASHBOARD_SIDE_REGION_MENU_COMPACT_HEIGHT = "63%";
export const DASHBOARD_SIDE_PANE_FULL_HEIGHT = "100%";
export const DASHBOARD_SIDE_PANE_SPLIT_HEIGHT = "63%";
export const DASHBOARD_SIDE_AUX_TOP = "64%";
export const DASHBOARD_SIDE_AUX_HEIGHT = "36%";

const DASHBOARD_MENU_FOCUS_RATIO = 0.28;
const DASHBOARD_SESSION_MENU_FOCUS_RATIO = 0.2;
const DASHBOARD_MIN_LIST_ROWS = 4;
const DASHBOARD_MENU_FOCUS_MIN_ROWS = 5;
const DASHBOARD_MENU_FOCUS_MAX_ROWS = 9;
const DASHBOARD_SESSION_MENU_FOCUS_MIN_ROWS = 4;
const DASHBOARD_SESSION_MENU_FOCUS_MAX_ROWS = 7;
const DASHBOARD_SESSION_EXPANDED_MENU_FOCUS_RATIO = 0.5;
const DASHBOARD_SESSION_EXPANDED_MENU_FOCUS_MAX_ROWS = 9;
const DASHBOARD_STACK_GAP_ROWS = 1;
const DASHBOARD_SIDE_AUX_RATIO = 0.36;
const DASHBOARD_SIDE_AUX_MIN_ROWS = 8;

const parsePercent = (value: string): number => {
  return Number.parseFloat(value) / 100;
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

export const getDashboardContentBottomRow = (
  screenHeight: number,
  showActivityLog: boolean,
): number => {
  const safeScreenHeight = Math.max(screenHeight, DASHBOARD_HEADER_HEIGHT + 1);

  if (showActivityLog) {
    return Math.max(
      DASHBOARD_HEADER_HEIGHT + 1,
      Math.floor(safeScreenHeight * parsePercent(DASHBOARD_LOG_TOP)),
    );
  }

  return Math.max(
    DASHBOARD_HEADER_HEIGHT + 1,
    safeScreenHeight - DASHBOARD_LOG_BOTTOM,
  );
};

export const getDashboardMainRegionHeightRows = (
  screenHeight: number,
  showActivityLog: boolean,
): number => {
  return Math.max(
    1,
    getDashboardContentBottomRow(screenHeight, showActivityLog) -
      DASHBOARD_HEADER_HEIGHT,
  );
};

export const getDashboardSessionChartLayoutRows = (screenHeight: number) => {
  const totalHeight = getDashboardMainRegionHeightRows(screenHeight, false);
  const topHeight = clamp(
    Math.round(totalHeight * parsePercent(DASHBOARD_SESSION_TOP_HEIGHT)),
    1,
    Math.max(1, totalHeight - 2),
  );
  const gapRows = totalHeight - topHeight > 1 ? DASHBOARD_STACK_GAP_ROWS : 0;
  const midHeight = Math.max(1, totalHeight - topHeight - gapRows);

  return {
    top: DASHBOARD_HEADER_HEIGHT,
    topHeight,
    midTop: DASHBOARD_HEADER_HEIGHT + topHeight + gapRows,
    midHeight,
  };
};

export const getDashboardMenuLayoutRows = (options: {
  screenHeight: number;
  showActivityLog: boolean;
  sessionActive: boolean;
  showFocusPane: boolean;
  expandedFocusPane?: boolean;
}) => {
  if (!options.showFocusPane) {
    const totalHeight = options.sessionActive
      ? getDashboardSessionChartLayoutRows(options.screenHeight).topHeight
      : getDashboardMainRegionHeightRows(
          options.screenHeight,
          options.showActivityLog,
        );

    return {
      mainTop: DASHBOARD_HEADER_HEIGHT,
      mainHeight: totalHeight,
      listTop: DASHBOARD_HEADER_HEIGHT,
      listHeight: totalHeight,
    };
  }

  const totalHeight = options.sessionActive
    ? getDashboardSessionChartLayoutRows(options.screenHeight).topHeight
    : getDashboardMainRegionHeightRows(
        options.screenHeight,
        options.showActivityLog,
      );
  const focusRatio =
    options.sessionActive && options.expandedFocusPane === true
      ? DASHBOARD_SESSION_EXPANDED_MENU_FOCUS_RATIO
      : options.sessionActive
        ? DASHBOARD_SESSION_MENU_FOCUS_RATIO
        : DASHBOARD_MENU_FOCUS_RATIO;
  const focusMinRows = options.sessionActive
    ? DASHBOARD_SESSION_MENU_FOCUS_MIN_ROWS
    : DASHBOARD_MENU_FOCUS_MIN_ROWS;
  const focusMaxRows =
    options.sessionActive && options.expandedFocusPane === true
      ? DASHBOARD_SESSION_EXPANDED_MENU_FOCUS_MAX_ROWS
      : options.sessionActive
        ? DASHBOARD_SESSION_MENU_FOCUS_MAX_ROWS
        : DASHBOARD_MENU_FOCUS_MAX_ROWS;

  const requestedFocusRows = Math.round(totalHeight * focusRatio);
  const focusHeight = clamp(
    requestedFocusRows,
    focusMinRows,
    Math.max(
      focusMinRows,
      Math.min(focusMaxRows, totalHeight - DASHBOARD_MIN_LIST_ROWS),
    ),
  );
  const gapRows =
    totalHeight - focusHeight > DASHBOARD_MIN_LIST_ROWS
      ? DASHBOARD_STACK_GAP_ROWS
      : 0;
  const listHeight = Math.max(1, totalHeight - focusHeight - gapRows);

  return {
    mainTop: DASHBOARD_HEADER_HEIGHT,
    mainHeight: focusHeight,
    listTop: DASHBOARD_HEADER_HEIGHT + focusHeight + gapRows,
    listHeight,
  };
};

export const getDashboardSidePaneSplitRows = (sideRegionHeight: number) => {
  const safeHeight = Math.max(1, sideRegionHeight);
  const auxHeight = clamp(
    Math.round(safeHeight * DASHBOARD_SIDE_AUX_RATIO),
    Math.min(DASHBOARD_SIDE_AUX_MIN_ROWS, Math.max(1, safeHeight - 1)),
    Math.max(1, safeHeight - 1),
  );
  const mainHeight = Math.max(1, safeHeight - auxHeight);

  return {
    mainHeight,
    auxTop: mainHeight,
    auxHeight: safeHeight - mainHeight,
  };
};

export const layout = {
  assessment: {
    mainPane: "Assessment Content",
    sidePane: "Hints and Tips",
  },
  challenge: {
    mainPane: "Challenge Content",
    sidePane: "Resources",
  },
};
