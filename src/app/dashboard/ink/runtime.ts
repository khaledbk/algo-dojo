import chalk from "chalk";
import { render } from "ink";
import { createElement } from "react";
import {
  appendActivityLogLine,
  replaceActivitySpinnerLine,
} from "@/app/dashboard/ink/activityLogBuffer";
import { prepareLessonLines } from "@/app/dashboard/shared/lessonRendering";
import { formatDashboardLine } from "@/app/dashboard/shared/formatting";
import { installDashboardConsoleBridge } from "@/app/dashboard/controllers/consoleBridge";
import {
  pickNextActivityLogSectionColor,
  type ActivityLogSectionColor,
} from "@/app/services/dashboard/activityLogSections";
import { createSystemMonitor } from "@/app/services/system/monitor";
import type { AppDashboard } from "@/app/dashboard/types";
import { DashboardApp } from "@/app/dashboard/ink/app";
import { DashboardStore } from "@/app/dashboard/ink/store";
import { initAppStore } from "@/app/state";
import { supportsRawTerminal } from "@/app/shell/runtime";

const DASHBOARD_ACTIVITY_SPINNER_FRAMES = [
  "⠋",
  "⠙",
  "⠹",
  "⠸",
  "⠼",
  "⠴",
  "⠦",
  "⠧",
  "⠇",
  "⠏",
];

const DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT = 160;

export const createInkDashboard = (options: {
  clearDashboardInstance: () => void;
}): AppDashboard => {
  if (!supportsRawTerminal()) {
    throw new Error(
      "Interactive Interview Playground requires an interactive terminal.",
    );
  }

  const store = new DashboardStore({
    store: initAppStore(),
  });
  const inkInstance = render(createElement(DashboardApp, { store }), {
    exitOnCtrlC: false,
    alternateScreen: true,
  });

  let destroyed = false;
  let activitySpinnerTimer: NodeJS.Timeout | undefined;
  let activitySpinnerOwner: symbol | undefined;
  let activitySpinnerIndex = -1;
  let activityLogSectionColor: ActivityLogSectionColor | undefined;

  const applyLogBuffer = (nextLines: string[], spinnerIndex: number): void => {
    activitySpinnerIndex = spinnerIndex;
    store.replaceLogLines(nextLines);
  };

  const appendLogLine = (line: string): void => {
    const nextBuffer = appendActivityLogLine(
      {
        lines: [...store.getState().logLines],
        spinnerIndex: activitySpinnerIndex,
      },
      line,
      DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT,
    );
    applyLogBuffer(nextBuffer.lines, nextBuffer.spinnerIndex);
  };

  const replaceSpinnerLine = (line: string | null): void => {
    const nextBuffer = replaceActivitySpinnerLine(
      {
        lines: [...store.getState().logLines],
        spinnerIndex: activitySpinnerIndex,
      },
      line,
      DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT,
    );
    applyLogBuffer(nextBuffer.lines, nextBuffer.spinnerIndex);
  };

  const stopActiveSpinner = (): void => {
    if (activitySpinnerTimer !== undefined) {
      clearInterval(activitySpinnerTimer);
      activitySpinnerTimer = undefined;
    }

    activitySpinnerOwner = undefined;
    replaceSpinnerLine(null);
  };

  const appendLogMessage = (message: string): void => {
    for (const line of message.split("\n")) {
      if (line.trim().length === 0) {
        continue;
      }
      appendLogLine(formatDashboardLine(line));
    }
  };

  const restoreConsole = installDashboardConsoleBridge({
    appendTaggedLogLine: appendLogLine,
    shouldAppendConsoleToActivityLog: () => true,
    shouldMirrorConsole: () => store.getState().mirrorConsoleToLesson,
    getLessonRenderer: () => store.getState().lessonRenderer,
    getLessonLines: () => store.getLessonLines(),
    setLessonLines: (lines) => {
      store.setLessonBaseLines(lines);
    },
    renderLessonContent: () => undefined,
    scrollLessonToBottom: () => {
      if (store.getState().lessonRenderer !== "code") {
        store.setLessonScroll(Number.MAX_SAFE_INTEGER);
      }
    },
    renderScreen: () => undefined,
  });

  const systemMonitor = createSystemMonitor({
    onUpdate(snapshot) {
      if (destroyed) {
        return;
      }
      store.setSystemSnapshot(snapshot);
    },
  });
  store.setSystemSnapshot(systemMonitor.getSnapshot());

  const api: AppDashboard = {
    available: true,
    async confirmAction(message, promptOptions) {
      return store.requestConfirm(message, promptOptions);
    },
    setBreadcrumb(parts) {
      store.setBreadcrumb(parts);
    },
    showMenu(title, items, navigation) {
      appendLogMessage(`Menu: ${title}`);
      return store.showMenu(title, items, navigation);
    },
    showLesson(title, body, lessonOptions) {
      const renderer = lessonOptions?.renderer ?? "prose";
      store.showLesson({
        title,
        renderer,
        lines: prepareLessonLines(body, renderer),
        mirrorConsoleToLesson: lessonOptions?.followConsole !== false,
      });
    },
    appendLessonLines(body) {
      store.appendLessonLines(
        prepareLessonLines(body, store.getState().lessonRenderer),
      );
    },
    getLessonLines() {
      return store.getLessonLines();
    },
    upsertLessonSection(id, body) {
      store.upsertLessonSection(
        id,
        prepareLessonLines(body, store.getState().lessonRenderer),
      );
    },
    removeLessonSection(id) {
      store.removeLessonSection(id);
    },
    setSideMetrics(metrics) {
      store.setSideMetrics(metrics);
    },
    setAuxiliaryPanel(panel) {
      store.setAuxiliaryPanel(panel);
    },
    promptText(prompt, promptOptions) {
      return store.promptText(prompt, promptOptions);
    },
    waitForContinue() {
      return store.waitForContinue();
    },
    waitForBenchmarkNextStep() {
      return store.waitForBenchmarkNextStep();
    },
    async showBenchmarkChart(chart) {
      store.showBenchmarkChart(chart);
    },
    async showComparisonChart(chart) {
      store.showComparisonChart(chart);
    },
    setActiveLearningMode(mode) {
      store.setActiveLearningMode(mode);
    },
    beginAlgorithmSession(title, preview) {
      store.beginAlgorithmSession(title, preview);
    },
    endAlgorithmSession() {
      store.endAlgorithmSession();
    },
    createWorkflowToken(scope) {
      return store.createWorkflowToken(scope);
    },
    startLogSection(title) {
      activityLogSectionColor = pickNextActivityLogSectionColor(
        activityLogSectionColor,
      );
      appendLogLine(
        `{${activityLogSectionColor}-fg}{bold}━━ ${title} ━━{/bold}{/${activityLogSectionColor}-fg}`,
      );
    },
    startActivitySpinner(message) {
      stopActiveSpinner();
      const owner = Symbol("activity-spinner");
      activitySpinnerOwner = owner;
      let frameIndex = 0;

      const renderFrame = () => {
        if (destroyed || activitySpinnerOwner !== owner) {
          return;
        }

        const frame =
          DASHBOARD_ACTIVITY_SPINNER_FRAMES[
            frameIndex % DASHBOARD_ACTIVITY_SPINNER_FRAMES.length
          ] ?? "•";
        frameIndex += 1;
        replaceSpinnerLine(`${chalk.magenta(frame)} ${chalk.yellow(message)}`);
      };

      renderFrame();
      activitySpinnerTimer = setInterval(renderFrame, 90);
      activitySpinnerTimer.unref?.();

      return () => {
        if (activitySpinnerOwner !== owner) {
          return;
        }

        stopActiveSpinner();
      };
    },
    log(message) {
      appendLogMessage(message);
    },
    destroy() {
      if (destroyed) {
        return;
      }

      destroyed = true;
      stopActiveSpinner();
      systemMonitor.dispose();
      restoreConsole();
      store.destroy();
      inkInstance.unmount();
      options.clearDashboardInstance();
    },
  };

  return api;
};
