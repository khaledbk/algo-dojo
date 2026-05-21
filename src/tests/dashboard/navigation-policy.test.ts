import assert from "node:assert/strict";
import test from "node:test";
import {
  DASHBOARD_BACK_KEYS,
  DASHBOARD_PROMPT_BACK_KEYS,
  DASHBOARD_QUIT_KEYS,
  buildDashboardFooterHint,
} from "@/app/dashboard/shared/navigationPolicy";

test("menu footer uses the available width and omits hidden capabilities", () => {
  const footer = buildDashboardFooterHint({
    kind: "menu",
    width: 96,
    canBack: true,
    canScrollLog: false,
    canScrollDetails: false,
  });

  assert.equal(footer.length, 96);
  assert.match(footer, /↑\/↓ move/);
  assert.match(footer, /Backspace back/);
  assert.match(footer, /Esc quit/);
  assert.doesNotMatch(footer, /←\/→ log/);
});

test("menu footer omits Backspace actions when no back action exists", () => {
  const footer = buildDashboardFooterHint({
    kind: "menu",
    width: 120,
    canBack: false,
    canScrollLog: true,
    canScrollDetails: true,
  });

  assert.match(footer, /\+\/- details/);
  assert.match(footer, /Esc quit/);
  assert.match(footer, /←\/→ log/);
  assert.doesNotMatch(footer, /Backspace/);
  assert.doesNotMatch(footer, /Backspace back/);
});

test("prompt footer reflects the focused-input contract", () => {
  const footer = buildDashboardFooterHint({
    kind: "prompt",
    width: 120,
    multiline: true,
    canScrollRead: true,
    canScrollDetails: false,
    canScrollLog: false,
  });

  assert.match(footer, /Enter submit/);
  assert.match(footer, /Shift\+Enter newline/);
  assert.match(footer, /Backspace delete/);
  assert.match(footer, /Ctrl-B back/);
  assert.match(footer, /Esc quit/);
  assert.match(footer, /↑\/↓ read/);
  assert.doesNotMatch(footer, /←\/→ log/);
});

test("assistant prompt footer exposes ask and empty-continue semantics", () => {
  const footer = buildDashboardFooterHint({
    kind: "assistantPrompt",
    width: 120,
    canScrollRead: true,
    canScrollDetails: true,
    canScrollLog: false,
  });

  assert.match(footer, /Enter ask/);
  assert.match(footer, /Empty continue/);
  assert.match(footer, /Ctrl-B back/);
  assert.match(footer, /Esc quit/);
  assert.match(footer, /↑\/↓ read/);
  assert.match(footer, /←\/→ details/);
});

test("results footer exposes sample scrolling when long tables are present", () => {
  const footer = buildDashboardFooterHint({
    kind: "results",
    width: 120,
    canScrollRead: true,
    canScrollDetails: false,
    canScrollLog: false,
    canScrollTable: true,
  });

  assert.match(footer, /←\/→ samples/);
  assert.match(footer, /↑\/↓ read/);
  assert.doesNotMatch(footer, /\[ \/ \] page/);
});

test("menu footer exposes details scrolling when the right pane can scroll", () => {
  const footer = buildDashboardFooterHint({
    kind: "menu",
    width: 120,
    canBack: true,
    canScrollLog: false,
    canScrollDetails: true,
  });

  assert.match(footer, /\+\/- details/);
});

test("shared navigation key groups match the accepted contract", () => {
  assert.deepEqual(DASHBOARD_QUIT_KEYS, ["escape"]);
  assert.deepEqual(DASHBOARD_BACK_KEYS, ["backspace"]);
  assert.deepEqual(DASHBOARD_PROMPT_BACK_KEYS, ["C-b"]);
});
