import assert from "node:assert/strict";
import test from "node:test";
import {
  appendActivityLogLine,
  replaceActivitySpinnerLine,
} from "@/app/dashboard/ink/activityLogBuffer";

const HISTORY_LIMIT = 160;

test("activity spinner keeps a single row when the log is already at capacity", () => {
  const fullBuffer = {
    lines: Array.from({ length: HISTORY_LIMIT }, (_, index) => `line ${index}`),
    spinnerIndex: -1,
  };

  const started = replaceActivitySpinnerLine(
    fullBuffer,
    "AI review Q1 · attempt 1 · gpt-oss:120b",
    HISTORY_LIMIT,
  );
  const updated = replaceActivitySpinnerLine(
    started,
    "AI review Q1 · attempt 1 · gpt-oss:120b",
    HISTORY_LIMIT,
  );

  assert.equal(started.lines.length, HISTORY_LIMIT);
  assert.equal(started.spinnerIndex, HISTORY_LIMIT - 1);
  assert.equal(updated.lines.length, HISTORY_LIMIT);
  assert.equal(updated.spinnerIndex, HISTORY_LIMIT - 1);
  assert.equal(
    updated.lines.filter((line) => line.includes("AI review Q1")).length,
    1,
  );
});

test("activity spinner index shifts left when another log line trims the buffer", () => {
  const started = replaceActivitySpinnerLine(
    {
      lines: Array.from(
        { length: HISTORY_LIMIT },
        (_, index) => `line ${index}`,
      ),
      spinnerIndex: -1,
    },
    "spinner",
    HISTORY_LIMIT,
  );

  const appended = appendActivityLogLine(started, "tail", HISTORY_LIMIT);
  const stopped = replaceActivitySpinnerLine(appended, null, HISTORY_LIMIT);

  assert.equal(appended.spinnerIndex, HISTORY_LIMIT - 2);
  assert.equal(appended.lines[HISTORY_LIMIT - 2], "spinner");
  assert.equal(appended.lines[HISTORY_LIMIT - 1], "tail");
  assert.equal(stopped.spinnerIndex, -1);
  assert.equal(stopped.lines.includes("spinner"), false);
  assert.equal(stopped.lines.at(-1), "tail");
});
