import { useInput } from "ink";
import {
  createPlaygroundExitSignal,
  DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
} from "@/app/dashboard/shared/navigationPolicy";
import {
  FOOTER_HEIGHT,
  HEADER_HEIGHT,
  MAIN_WIDTH_RATIO,
  SYSTEM_STATS_HEIGHT,
} from "@/app/dashboard/ink/constants";
import { getLessonMaxScrollOffset } from "@/app/dashboard/ink/lessonLayout";
import { DashboardStore } from "@/app/dashboard/ink/store";
import {
  getChartTableView,
  getLessonViewport,
  getMenuDetailsPaneHeight,
  getMenuDetailsPaneWidth,
  getMenuDetailsView,
  getSideMetricsView,
  resolveActiveMode,
  resolveNextScrollOffset,
  resolveSidePanePrompt,
} from "@/app/dashboard/ink/view-model";
import { getDashboardMainRegionHeightRows } from "@/app/dashboard/shared/layout";
import { shouldShowDashboardActivityLog } from "@/app/dashboard/shared/activityLogPolicy";

export const useDashboardInput = (options: {
  columns: number;
  rows: number;
  store: DashboardStore;
}): void => {
  useInput((input, key) => {
    const current = options.store.getState();
    const confirmExit = async (
      message = DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION.message,
    ) => {
      return options.store.requestConfirm(message, {
        confirmLabel: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION.confirmLabel,
        cancelLabel: DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION.cancelLabel,
      });
    };

    const isCtrlC = key.ctrl && input === "c";

    if (current.confirm !== null) {
      if (key.leftArrow || key.upArrow || input === "h" || input === "k") {
        options.store.moveConfirmSelection("previous");
      } else if (
        key.rightArrow ||
        key.downArrow ||
        input === "l" ||
        input === "j"
      ) {
        options.store.moveConfirmSelection("next");
      } else if (key.return || input === " ") {
        options.store.handleConfirmResult(current.confirm.selectedIndex === 1);
      } else if (key.escape || isCtrlC || input === "q" || input === "b") {
        options.store.handleConfirmResult(false);
      }
      return;
    }

    const chartTableView =
      current.session.chart === null
        ? null
        : getChartTableView(
            current,
            options.rows - HEADER_HEIGHT - SYSTEM_STATS_HEIGHT - FOOTER_HEIGHT,
          );
    const chartTableStep = Math.max(1, chartTableView?.visibleRowCount ?? 1);

    const scrollChartTable = (delta: number): boolean => {
      if (chartTableView === null || chartTableView.maxOffset === 0) {
        return false;
      }

      options.store.incrementChartTableOffset(delta, chartTableView.maxOffset);
      return true;
    };

    const scrollChartTableWithArrows = (): boolean => {
      if (key.leftArrow) {
        return scrollChartTable(-chartTableStep);
      }

      if (key.rightArrow) {
        return scrollChartTable(chartTableStep);
      }

      return false;
    };

    const scrollMenuDetails = (delta: number): boolean => {
      if (current.interaction?.kind !== "menu") {
        return false;
      }

      const detailsView = getMenuDetailsView({
        menu: current.interaction,
        width: getMenuDetailsPaneWidth(options.columns),
        height: getMenuDetailsPaneHeight(current, options.rows),
        scroll: current.menuDetailsScroll,
      });
      if (detailsView.maxScroll === 0) {
        return false;
      }

      const step = Math.max(
        1,
        Math.floor(getMenuDetailsPaneHeight(current, options.rows) / 2),
      );
      options.store.setMenuDetailsScroll(
        resolveNextScrollOffset(
          current.menuDetailsScroll,
          detailsView.maxScroll,
          delta * step,
        ),
      );
      return true;
    };

    const scrollSidePane = (delta: number): boolean => {
      if (current.baseMode === "menu" || current.baseMode === "chart") {
        return false;
      }

      const showLog = shouldShowDashboardActivityLog({
        activeMode: resolveActiveMode(current),
        activeLearningMode: current.activeLearningMode,
      });
      const sideWidth = Math.max(
        16,
        options.columns -
          Math.max(24, Math.floor(options.columns * MAIN_WIDTH_RATIO)),
      );
      const sidePaneView = getSideMetricsView({
        state: current,
        width: sideWidth,
        height: getDashboardMainRegionHeightRows(options.rows, showLog),
        prompt: resolveSidePanePrompt(current),
        auxiliaryPanel: current.auxiliaryPanel,
        showScrollIndicator: false,
      });

      if (sidePaneView.maxScroll === 0) {
        return false;
      }

      options.store.setSidePaneScroll(
        resolveNextScrollOffset(
          current.sidePaneScroll,
          sidePaneView.maxScroll,
          delta,
        ),
      );
      return true;
    };

    const scrollSidePaneWithArrows = (): boolean => {
      if (key.leftArrow) {
        return scrollSidePane(-1);
      }

      if (key.rightArrow) {
        return scrollSidePane(1);
      }

      return false;
    };

    const scrollLessonByDelta = (delta: number): boolean => {
      const lessonViewport = getLessonViewport({
        state: current,
        width: options.columns,
        height: options.rows,
      });

      if (lessonViewport === null) {
        return false;
      }

      const maxScroll = getLessonMaxScrollOffset(lessonViewport);
      options.store.setLessonScroll(
        resolveNextScrollOffset(current.lessonScroll, maxScroll, delta),
      );
      return true;
    };

    const scrollLessonWithArrows = () => {
      if (key.upArrow) {
        return scrollLessonByDelta(-1);
      }

      if (key.downArrow) {
        return scrollLessonByDelta(1);
      }

      return false;
    };

    const scrollLessonNavigation = () => {
      if (scrollLessonWithArrows()) {
        return true;
      }

      if (input === "k") {
        return scrollLessonByDelta(-1);
      }

      if (input === "j") {
        return scrollLessonByDelta(1);
      }

      return false;
    };

    const scrollLogWithArrows = () => {
      if (key.leftArrow) {
        options.store.incrementLogScroll(1);
        return true;
      }

      if (key.rightArrow) {
        options.store.incrementLogScroll(-1);
        return true;
      }

      return false;
    };

    const scrollLogNavigation = () => {
      if (scrollLogWithArrows()) {
        return true;
      }

      if (input === "h") {
        options.store.incrementLogScroll(1);
        return true;
      }

      if (input === "l") {
        options.store.incrementLogScroll(-1);
        return true;
      }

      return false;
    };

    const interaction = current.interaction;

    if (interaction?.kind === "menu") {
      if (interaction.resolving) {
        return;
      }

      if (key.upArrow || input === "k") {
        options.store.moveMenuSelection(-1);
        return;
      }
      if (key.downArrow || input === "j") {
        options.store.moveMenuSelection(1);
        return;
      }
      if (key.home) {
        options.store.setMenuSelection(0);
        return;
      }
      if (key.end) {
        options.store.setMenuSelection(interaction.items.length - 1);
        return;
      }
      if (/^[1-9]$/.test(input)) {
        options.store.setMenuSelection(Number(input) - 1);
        return;
      }
      if (input === "+" || input === "=") {
        if (scrollMenuDetails(1)) {
          return;
        }
      }
      if (input === "-") {
        if (scrollMenuDetails(-1)) {
          return;
        }
      }
      if (scrollLogWithArrows()) {
        return;
      }
      if (key.return) {
        options.store.resolveSelectedMenuItem();
        return;
      }
      if (key.backspace && interaction.navigation?.backLabel !== undefined) {
        options.store.resolveMenuBack();
        return;
      }
      if (key.escape || isCtrlC) {
        const exitConfirmation = interaction.navigation?.confirmExit;
        if (exitConfirmation === undefined) {
          options.store.resolveMenuExit();
          return;
        }
        void options.store
          .requestConfirm(exitConfirmation.message, {
            confirmLabel: exitConfirmation.confirmLabel,
            cancelLabel: exitConfirmation.cancelLabel,
          })
          .then((confirmed) => {
            if (!confirmed) {
              return;
            }
            options.store.resolveMenuExit();
          });
        return;
      }
      return;
    }

    if (interaction?.kind === "prompt") {
      if (interaction.submitted) {
        if (
          interaction.options?.scrollMainTextWithArrows === true &&
          scrollLessonNavigation()
        ) {
          return;
        }

        if (current.baseMode === "chart" && scrollChartTableWithArrows()) {
          return;
        }

        if (scrollSidePaneWithArrows()) {
          return;
        }

        scrollLogNavigation();
        return;
      }

      if (key.escape || isCtrlC) {
        void confirmExit().then((confirmed) => {
          if (confirmed) {
            options.store.rejectPrompt(createPlaygroundExitSignal());
          }
        });
        return;
      }

      if (key.ctrl && input === "b") {
        options.store.resolvePromptBack();
        return;
      }

      if (
        (key.ctrl && (input === "d" || input === "s")) ||
        (key.return && !(interaction.options?.multiline === true && key.shift))
      ) {
        options.store.submitPromptValue();
        return;
      }

      if (key.return && interaction.options?.multiline === true && key.shift) {
        options.store.appendPromptValue("\n");
        return;
      }

      if (key.backspace || key.delete) {
        options.store.trimPromptValue();
        return;
      }

      if (
        interaction.options?.scrollMainTextWithArrows === true &&
        scrollLessonWithArrows()
      ) {
        return;
      }

      if (current.baseMode === "chart" && scrollChartTableWithArrows()) {
        return;
      }

      if (scrollSidePaneWithArrows()) {
        return;
      }

      if (scrollLogWithArrows()) {
        return;
      }

      if (!key.ctrl && !key.meta && input.length > 0) {
        options.store.appendPromptValue(input);
      }
      return;
    }

    if (interaction?.kind === "continue") {
      if (Date.now() < interaction.readyAt) {
        return;
      }
      if (key.return || input === " " || key.backspace) {
        options.store.resolveContinue();
        return;
      }
      if (key.escape || isCtrlC) {
        void confirmExit().then((confirmed) => {
          if (confirmed) {
            options.store.rejectContinue(createPlaygroundExitSignal());
          }
        });
        return;
      }
      if (scrollChartTableWithArrows()) {
        return;
      }
      if (scrollLessonNavigation()) {
        return;
      }
      if (scrollSidePaneWithArrows()) {
        return;
      }
      scrollLogNavigation();
      return;
    }

    if (interaction?.kind === "benchmarkNext") {
      if (input === "r") {
        options.store.resolveBenchmarkNextStep("rerun");
        return;
      }
      if (key.backspace) {
        options.store.resolveBenchmarkNextStep("back");
        return;
      }
      if (key.escape || isCtrlC) {
        void confirmExit().then((confirmed) => {
          if (confirmed) {
            options.store.resolveBenchmarkNextStep("exit");
          }
        });
        return;
      }
      if (scrollChartTableWithArrows()) {
        return;
      }
      if (scrollLessonNavigation()) {
        return;
      }
      if (scrollSidePaneWithArrows()) {
        return;
      }
      scrollLogNavigation();
      return;
    }

    if (scrollChartTableWithArrows()) {
      return;
    }
    if (scrollLessonNavigation()) {
      return;
    }
    if (scrollSidePaneWithArrows()) {
      return;
    }
    scrollLogNavigation();
  });
};
