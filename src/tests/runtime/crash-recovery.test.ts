import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCrashRecoveryOutput,
  buildCrashRecoveryReset,
  formatFatalRuntimeReport,
} from "@/app/runtime/dashboard/crashRecovery";

test("crash recovery reset restores terminal modes", () => {
  const reset = buildCrashRecoveryReset();

  assert.equal(reset.includes("\u001b[0m"), true);
  assert.equal(reset.includes("\u001b[?25h"), true);
  assert.equal(reset.includes("\u001b[?1049l"), true);
  assert.equal(reset.includes("\u001b[?2004l"), true);
});

test("fatal runtime report stays readable for errors and objects", () => {
  const error = new Error("boom");
  const errorReport = formatFatalRuntimeReport("uncaughtException", error);
  const objectReport = formatFatalRuntimeReport("unhandledRejection", {
    reason: "gateway timeout",
  });

  assert.match(errorReport, /Algorythmics crashed during uncaughtException/);
  assert.match(errorReport, /boom/);
  assert.match(objectReport, /gateway timeout/);
});

test("crash recovery output prepends the terminal reset sequence", () => {
  const output = buildCrashRecoveryOutput(
    "main.catch",
    new Error("render failed"),
  );

  assert.equal(output.startsWith("\u001b"), true);
  assert.match(output, /render failed/);
});
