import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import { fitLines } from "@/app/ink/text";
import {
  renderDashboard,
  resolveNextScrollOffset,
} from "@/app/dashboard/ink/app";
import { buildBaseState } from "@/tests/dashboard/rendering.fixtures";

test("fitLines clamps oversized scroll to the last visible lines", () => {
  const lines = fitLines({
    lines: ["alpha", "beta", "gamma"],
    width: 20,
    height: 2,
    scroll: Number.MAX_SAFE_INTEGER,
    wrap: false,
  }).map((line) => stripAnsi(line).trimEnd());

  assert.deepEqual(lines, ["beta", "gamma"]);
});

test("resolveNextScrollOffset normalizes a sentinel scroll before moving", () => {
  assert.equal(resolveNextScrollOffset(Number.MAX_SAFE_INTEGER, 14, -1), 13);
  assert.equal(resolveNextScrollOffset(Number.MAX_SAFE_INTEGER, 14, 1), 14);
});

test("tiny terminals still render the resize guidance", () => {
  const output = renderDashboard(buildBaseState(), 40, 12);

  assert.match(output, /Terminal too small/);
  assert.match(output, /40x12/);
});
