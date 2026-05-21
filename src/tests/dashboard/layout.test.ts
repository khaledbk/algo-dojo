import assert from "node:assert/strict";
import test from "node:test";
import {
  DASHBOARD_HEADER_HEIGHT,
  getDashboardContentBottomRow,
  getDashboardMainRegionHeightRows,
  getDashboardMenuLayoutRows,
  getDashboardSessionChartLayoutRows,
  getDashboardSidePaneSplitRows,
} from "@/app/dashboard/shared/layout";

test("dashboard menu layout fills the visible content region without gaps", () => {
  const screenHeight = 40;
  const layout = getDashboardMenuLayoutRows({
    screenHeight,
    showActivityLog: true,
    sessionActive: false,
    showFocusPane: true,
  });

  assert.equal(layout.mainTop, DASHBOARD_HEADER_HEIGHT);
  assert.equal(
    layout.listTop + layout.listHeight,
    getDashboardContentBottomRow(screenHeight, true),
  );
});

test("dashboard session menu layout fills the session preview top region", () => {
  const screenHeight = 40;
  const layout = getDashboardMenuLayoutRows({
    screenHeight,
    showActivityLog: false,
    sessionActive: true,
    showFocusPane: true,
  });
  const sessionChart = getDashboardSessionChartLayoutRows(screenHeight);

  assert.equal(layout.mainTop, DASHBOARD_HEADER_HEIGHT);
  assert.equal(
    layout.listTop + layout.listHeight,
    DASHBOARD_HEADER_HEIGHT + sessionChart.topHeight,
  );
});

test("dashboard session chart layout consumes the full hidden-log content region", () => {
  const screenHeight = 40;
  const chartLayout = getDashboardSessionChartLayoutRows(screenHeight);

  assert.equal(
    chartLayout.topHeight + chartLayout.midHeight + 1,
    getDashboardMainRegionHeightRows(screenHeight, false),
  );
});

test("dashboard side pane split consumes the full side region height", () => {
  const split = getDashboardSidePaneSplitRows(32);

  assert.equal(split.mainHeight + split.auxHeight, 32);
  assert.equal(split.auxTop, split.mainHeight);
});
