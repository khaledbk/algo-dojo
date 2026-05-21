import { terminalPalette } from "@/utils/terminalPalette";

const dashboardPalette = terminalPalette.dashboard;

export const DASHBOARD_PATCH_SUPPORTED_COLORS = new Set([
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
  "normal",
]);

export const DASHBOARD_SUBDUED_TAG = dashboardPalette.subduedTag;
export const DASHBOARD_TEXT_COLOR = dashboardPalette.textColor;
export const DASHBOARD_AXIS_COLOR = dashboardPalette.axisColor;
export const DASHBOARD_MENU_ITEM_COLOR = dashboardPalette.menuItemColor;
export const DASHBOARD_MENU_SELECTED_BG =
  dashboardPalette.menuSelectedBackground;
export const DASHBOARD_MENU_SELECTED_FG =
  dashboardPalette.menuSelectedForeground;
export const DASHBOARD_LOG_TEXT_COLOR = dashboardPalette.logTextColor;
export const DASHBOARD_FOOTER_FG = dashboardPalette.footerForeground;
export const DASHBOARD_FOOTER_BG = dashboardPalette.footerBackground;

// eslint-disable-next-line no-control-regex
export const DASHBOARD_ANSI_PATTERN = /\u001B\[([0-9;]*)([A-Za-z])/g;

export const DASHBOARD_SGR_OPEN: Record<number, string> = {
  1: "{bold}",
  2: `{${DASHBOARD_SUBDUED_TAG}}`,
  4: "{underline}",
  30: "{black-fg}",
  31: "{red-fg}",
  32: "{green-fg}",
  33: "{yellow-fg}",
  34: "{blue-fg}",
  35: "{magenta-fg}",
  36: "{cyan-fg}",
  37: "{white-fg}",
  90: `{${DASHBOARD_SUBDUED_TAG}}`,
  91: "{red-fg}",
  92: "{green-fg}",
  93: "{yellow-fg}",
  94: "{blue-fg}",
  95: "{magenta-fg}",
  96: "{cyan-fg}",
  97: "{white-fg}",
};

export const DASHBOARD_SEMANTIC_HIGHLIGHTS: Array<{
  pattern: RegExp;
  tag: string;
}> = [
  {
    pattern: /\b(correct|passed?|success|✓|ok)\b/i,
    tag: dashboardPalette.successTag,
  },
  { pattern: /\b(wrong|failed?|missed|✗|error)\b/i, tag: "red-fg" },
  { pattern: /\b(skipped|warning|hint)\b/i, tag: dashboardPalette.warningTag },
  { pattern: /\b(score|result|summary)\b/i, tag: dashboardPalette.infoTag },
];

export const DASHBOARD_COMPARISON_PALETTE = [
  "cyan",
  "yellow",
  "green",
  "magenta",
  "red",
  "blue",
  "white",
  "gray",
];

export const DASHBOARD_PROGRESS_BAR_WIDTH = 20;
export const DASHBOARD_BREADCRUMB_ROOT = "Playground";

export const DASHBOARD_COPY = {
  appTitle: "Algorythmics",
  interactiveTerminalError: "Algorythmics requires an interactive terminal.",
  headerTitleMarkup: "{bold}Algorythmics{/bold}",
  backDescription: "Return to the previous menu.",
  exitDescription: "Leave the playground.",
} as const;
