import {
  formatDashboardLine,
  normalizeForLog,
} from "@/app/dashboard/shared/formatting";
import { prepareLessonLines } from "@/app/dashboard/shared/lessonRendering";
import type { DashboardLessonRenderer } from "@/app/dashboard/types";

export const installDashboardConsoleBridge = (options: {
  appendTaggedLogLine: (line: string) => void;
  shouldAppendConsoleToActivityLog: () => boolean;
  shouldMirrorConsole: () => boolean;
  getLessonRenderer: () => DashboardLessonRenderer;
  getLessonLines: () => string[];
  setLessonLines: (lines: string[]) => void;
  renderLessonContent: () => void;
  scrollLessonToBottom: () => void;
  renderScreen: () => void;
}): (() => void) => {
  const originalConsoleLog = console.log;
  const originalConsoleError = console.error;
  const originalConsoleWarn = console.warn;
  const originalConsoleInfo = console.info;

  const forwardConsole = (parts: unknown[]): void => {
    const raw = normalizeForLog(parts);
    if (raw.trim().length === 0) {
      return;
    }

    const lines = raw.split("\n").filter((line) => line.trim().length > 0);
    const lessonRenderer = options.getLessonRenderer();
    if (options.shouldAppendConsoleToActivityLog()) {
      for (const line of lines) {
        options.appendTaggedLogLine(formatDashboardLine(line));
      }
    }

    if (options.shouldMirrorConsole() && lines.length > 0) {
      options.setLessonLines(
        [
          ...options.getLessonLines(),
          ...prepareLessonLines(lines, lessonRenderer),
        ].slice(-400),
      );
      options.renderLessonContent();
      if (lessonRenderer !== "code") {
        options.scrollLessonToBottom();
      }
    }

    options.renderScreen();
  };

  console.log = (...parts: unknown[]) => forwardConsole(parts);
  console.info = (...parts: unknown[]) => forwardConsole(parts);
  console.warn = (...parts: unknown[]) => forwardConsole(parts);
  console.error = (...parts: unknown[]) => forwardConsole(parts);

  return () => {
    console.log = originalConsoleLog;
    console.info = originalConsoleInfo;
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  };
};
