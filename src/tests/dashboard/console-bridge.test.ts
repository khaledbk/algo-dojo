import assert from "node:assert/strict";
import test from "node:test";
import { installDashboardConsoleBridge } from "@/app/dashboard/controllers/consoleBridge";

test("console bridge mirrors transcript lines without appending to the hidden activity log", () => {
  const activityLogLines: string[] = [];
  let lessonLines: string[] = [];

  const restoreConsole = installDashboardConsoleBridge({
    appendTaggedLogLine: (line) => {
      activityLogLines.push(line);
    },
    shouldAppendConsoleToActivityLog: () => false,
    shouldMirrorConsole: () => true,
    getLessonRenderer: () => "prose",
    getLessonLines: () => lessonLines,
    setLessonLines: (lines) => {
      lessonLines = lines;
    },
    renderLessonContent: () => {},
    scrollLessonToBottom: () => {},
    renderScreen: () => {},
  });

  try {
    console.log("first line\nsecond line");
  } finally {
    restoreConsole();
  }

  assert.deepEqual(activityLogLines, []);
  assert.deepEqual(lessonLines, ["first line", "second line"]);
});

test("console bridge still appends lines to the activity log when it is visible", () => {
  const activityLogLines: string[] = [];
  let lessonLines: string[] = [];

  const restoreConsole = installDashboardConsoleBridge({
    appendTaggedLogLine: (line) => {
      activityLogLines.push(line);
    },
    shouldAppendConsoleToActivityLog: () => true,
    shouldMirrorConsole: () => false,
    getLessonRenderer: () => "prose",
    getLessonLines: () => lessonLines,
    setLessonLines: (lines) => {
      lessonLines = lines;
    },
    renderLessonContent: () => {},
    scrollLessonToBottom: () => {},
    renderScreen: () => {},
  });

  try {
    console.log("visible log line");
  } finally {
    restoreConsole();
  }

  assert.deepEqual(activityLogLines, ["visible log line"]);
  assert.deepEqual(lessonLines, []);
});

test("console bridge keeps raw ansi when mirroring into a code lesson", () => {
  let lessonLines: string[] = [];
  let scrollCalls = 0;

  const restoreConsole = installDashboardConsoleBridge({
    appendTaggedLogLine: () => {},
    shouldAppendConsoleToActivityLog: () => false,
    shouldMirrorConsole: () => true,
    getLessonRenderer: () => "code",
    getLessonLines: () => lessonLines,
    setLessonLines: (lines) => {
      lessonLines = lines;
    },
    renderLessonContent: () => {},
    scrollLessonToBottom: () => {
      scrollCalls += 1;
    },
    renderScreen: () => {},
  });

  try {
    console.log("\u001b[36mcolored line\u001b[0m");
  } finally {
    restoreConsole();
  }

  assert.deepEqual(lessonLines, ["\u001b[36mcolored line\u001b[0m"]);
  assert.equal(scrollCalls, 0);
});

test("console bridge still requests bottom scroll for prose transcript lessons", () => {
  let lessonLines: string[] = [];
  let scrollCalls = 0;

  const restoreConsole = installDashboardConsoleBridge({
    appendTaggedLogLine: () => {},
    shouldAppendConsoleToActivityLog: () => false,
    shouldMirrorConsole: () => true,
    getLessonRenderer: () => "prose",
    getLessonLines: () => lessonLines,
    setLessonLines: (lines) => {
      lessonLines = lines;
    },
    renderLessonContent: () => {},
    scrollLessonToBottom: () => {
      scrollCalls += 1;
    },
    renderScreen: () => {},
  });

  try {
    console.log("latest transcript line");
  } finally {
    restoreConsole();
  }

  assert.deepEqual(lessonLines, ["latest transcript line"]);
  assert.equal(scrollCalls, 1);
});
