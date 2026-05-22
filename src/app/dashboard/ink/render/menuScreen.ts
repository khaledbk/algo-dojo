import chalk from "chalk";
import { getDashboardMenuLayoutRows } from "@/app/dashboard/shared/layout";
import { renderSideMetricsLines } from "@/app/dashboard/ink/charts";
import {
  fitMenuPaneLines,
  renderMenuFocusLines,
  renderMenuListLines,
  resolveMenuListTitle,
} from "@/app/dashboard/ink/render/menu";
import { joinColumns, makeFrame } from "@/app/ink/text";
import { getMenuDetailsView } from "@/app/dashboard/ink/view-model";
import type { DashboardState } from "@/app/dashboard/ink/types";
import { renderSideColumn } from "@/app/dashboard/ink/render/sideColumn";

export const renderMenuScreen = (options: {
  state: DashboardState;
  width: number;
  height: number;
  topRegionHeight: number;
  mainWidth: number;
  sideWidth: number;
  showLog: boolean;
}): string[] => {
  const menu = options.state.interaction;
  if (options.state.baseMode !== "menu" || menu?.kind !== "menu") {
    return [];
  }

  const layout = getDashboardMenuLayoutRows({
    screenHeight: options.height,
    sessionActive: options.state.session.active,
    showActivityLog: options.showLog,
    showFocusPane: true,
    expandedFocusPane: menu.navigation?.preserveSidePane === true,
  });
  const focusLines = fitMenuPaneLines({
    lines: renderMenuFocusLines(menu),
    width: Math.max(1, options.mainWidth - 2),
    height: Math.max(1, layout.mainHeight - 2),
    scroll: options.state.lessonScroll,
  });
  const menuDetailsView = getMenuDetailsView({
    menu,
    width: options.sideWidth,
    height: Math.max(1, options.topRegionHeight - 2),
    scroll: options.state.menuDetailsScroll,
  });
  const leftTop = makeFrame({
    width: options.mainWidth,
    height: layout.mainHeight,
    title: " Focus ",
    borderColor: chalk.green,
    contentLines: focusLines,
  });
  const leftBottom = makeFrame({
    width: options.mainWidth,
    height: layout.listHeight,
    title: resolveMenuListTitle(menu),
    borderColor: chalk.green,
    contentLines: renderMenuListLines(
      menu,
      Math.max(1, options.mainWidth - 2),
      Math.max(1, layout.listHeight - 2),
    ),
  });
  const leftGap = Array.from(
    {
      length: Math.max(
        0,
        options.topRegionHeight - leftTop.length - leftBottom.length,
      ),
    },
    () => " ".repeat(options.mainWidth),
  );
  const rightColumn =
    menu.navigation?.preserveSidePane === true
      ? renderSideColumn({
          width: options.sideWidth,
          height: options.topRegionHeight,
          sideMetricsLines: renderSideMetricsLines(
            options.state.sideMetrics,
            Math.max(1, options.sideWidth - 2),
          ),
          auxiliaryPanel: options.state.auxiliaryPanel,
          prompt: null,
        })
      : makeFrame({
          width: options.sideWidth,
          height: options.topRegionHeight,
          title: ` ${menuDetailsView.title} `,
          borderColor: chalk.yellow,
          wrap: false,
          contentLines: menuDetailsView.lines,
        });

  return joinColumns([
    {
      lines: [...leftTop, ...leftGap, ...leftBottom],
      width: options.mainWidth,
    },
    { lines: rightColumn, width: options.sideWidth },
  ]);
};
