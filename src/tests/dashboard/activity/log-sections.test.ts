import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVITY_LOG_SECTION_COLORS,
  pickNextActivityLogSectionColor,
} from "@/app/services/dashboard/activityLogSections";

test("pickNextActivityLogSectionColor never repeats the previous color", () => {
  const color = pickNextActivityLogSectionColor("cyan", () => 0);

  assert.notEqual(color, "cyan");
  assert.ok(ACTIVITY_LOG_SECTION_COLORS.includes(color));
});

test("pickNextActivityLogSectionColor always returns a palette color", () => {
  const color = pickNextActivityLogSectionColor(undefined, () => 0.99);

  assert.ok(ACTIVITY_LOG_SECTION_COLORS.includes(color));
});
