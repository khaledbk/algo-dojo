import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRunLessonBody,
  buildRunInputSnapshot,
  normalizeRunExportName,
  parseRunArgumentValue,
  RUN_RERUN_PROMPT_OPTIONS,
  type RunArgumentSpec,
} from "@/app/flows/modes/run";

test("run mode normalizes export names from kebab-case keys", () => {
  assert.equal(normalizeRunExportName("is-palindrome"), "isPalindrome");
  assert.equal(normalizeRunExportName("knapsack-01"), "knapsack01");
});

test("run mode parses typed arguments and preserves multi-arg shape", () => {
  const args: RunArgumentSpec[] = [
    { name: "source", type: "string" },
    { name: "target", type: "number" },
    { name: "payload", type: "json" },
  ];
  const values = [
    parseRunArgumentValue("ADOBECODEBANC", "string"),
    parseRunArgumentValue("9", "number"),
    parseRunArgumentValue("[1,2,3]", "json"),
  ];

  assert.deepEqual(buildRunInputSnapshot(args, values), {
    source: "ADOBECODEBANC",
    target: 9,
    payload: [1, 2, 3],
  });
});

test("run mode lesson body keeps read content visible", () => {
  const lines = buildRunLessonBody(
    [
      "Check whether a string reads the same forwards and backwards.",
      "",
      "── Source ──",
      "export const isPalindrome = (text: string): boolean => {",
      "  return true;",
      "};",
    ],
    [{ name: "text", type: "string", default: "racecar" }],
  );

  assert.equal(
    lines[0],
    "Check whether a string reads the same forwards and backwards.",
  );
  assert.ok(
    lines.includes(
      "Run input is below. Use Up/Down to scroll this section while typing.",
    ),
  );
  assert.ok(lines.includes("── Source ──"));
});

test("run mode rerun prompt preserves the source lesson", () => {
  assert.deepEqual(RUN_RERUN_PROMPT_OPTIONS, {
    placeholder: "press enter",
    hint: "Enter submit · Backspace delete · Ctrl-B back · Esc quit",
    preserveMainText: true,
    scrollMainTextWithArrows: true,
  });
});
