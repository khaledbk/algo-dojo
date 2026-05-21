import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTerminalPalette,
  resolvePlaygroundColorMode,
} from "@/utils/terminalPalette";

test("terminal palette honors explicit PLAYGROUND_COLOR_MODE override", () => {
  assert.equal(
    resolvePlaygroundColorMode({ PLAYGROUND_COLOR_MODE: "light" }),
    "light",
  );
  assert.equal(
    resolvePlaygroundColorMode({ PLAYGROUND_COLOR_MODE: "dark" }),
    "dark",
  );
});

test("terminal palette infers dark and light backgrounds from COLORFGBG", () => {
  assert.equal(resolvePlaygroundColorMode({ COLORFGBG: "15;0" }), "dark");
  assert.equal(resolvePlaygroundColorMode({ COLORFGBG: "0;15" }), "light");
});

test("terminal palette uses contrast-safe neutral colors for each mode", () => {
  const darkPalette = buildTerminalPalette("dark");
  const lightPalette = buildTerminalPalette("light");

  assert.equal(darkPalette.dashboard.textColor, "white");
  assert.equal(darkPalette.dashboard.subduedTag, "white-fg");
  assert.equal(darkPalette.dashboard.menuSelectedForeground, "white");

  assert.equal(lightPalette.dashboard.textColor, "black");
  assert.equal(lightPalette.dashboard.subduedTag, "black-fg");
  assert.equal(lightPalette.dashboard.menuSelectedForeground, "black");
});
