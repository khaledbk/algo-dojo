import assert from "node:assert/strict";
import test from "node:test";
import { prepareLessonLines } from "@/app/dashboard/shared/lessonRendering";
import { buildSourceBackedLessonOptions } from "@/app/flows/modes/read";
import { highlightSourceForReadMode } from "@/app/presenters/sourceHighlight";

const ANSI_ESCAPE_PATTERN = new RegExp(String.raw`\u001b\[[0-9;]*m`, "g");
const ANSI_TRUECOLOR_PATTERN = new RegExp(
  String.raw`\u001b\[[0-9;]*38;2;\d+;\d+;\d+m`,
);

test("code lesson lines keep literal braces", () => {
  const lines = prepareLessonLines(
    "\u001b[36m── Source ──\u001b[0m\nconst value = { count: 1 };",
    "code",
  );

  assert.equal(lines[1], "const value = { count: 1 };");
  assert.ok(!lines[1].includes("{open}"));
  assert.ok(lines[0].includes("\u001b[36m"));
});

test("prose lesson lines still escape braces for dashboard markup tags", () => {
  const lines = prepareLessonLines("const value = { count: 1 };", "prose");

  assert.notEqual(lines[0], "const value = { count: 1 };");
  assert.ok(lines[0].includes("{close}"));
});

test("source highlighting emits ansi while preserving braces", async () => {
  const rendered = await highlightSourceForReadMode({
    path: "src/example.ts",
    code: "const value = { count: 1 };\n",
    colorMode: "dark",
  });
  const visibleText = rendered.replace(ANSI_ESCAPE_PATTERN, "");

  assert.ok(rendered.includes("\u001b["));
  assert.ok(!ANSI_TRUECOLOR_PATTERN.test(rendered));
  assert.ok(visibleText.includes("{ count: 1 }"));
  assert.ok(!rendered.includes("{open}"));
});

test("source-backed lesson options always keep the code renderer", () => {
  assert.deepEqual(buildSourceBackedLessonOptions(), {
    followConsole: false,
    renderer: "code",
  });
  assert.deepEqual(buildSourceBackedLessonOptions({ followConsole: true }), {
    followConsole: true,
    renderer: "code",
  });
});
