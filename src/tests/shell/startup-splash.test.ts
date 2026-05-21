import assert from "node:assert/strict";
import test from "node:test";
import { playStartupSplash } from "@/app/shell/startup/splash";
import type { SplashClock, SplashRenderer } from "@/app/shell/boot/types";

const ANSI_ESCAPE_PATTERN = new RegExp(String.raw`\u001b\[[0-9;]*m`, "g");

test("startup splash replays queued progress events instead of jumping to the last item", async () => {
  const renderedFrames: string[] = [];
  let currentTime = 0;

  const clock: SplashClock = {
    now: () => currentTime,
    sleep: async (ms) => {
      currentTime += ms;
    },
  };

  const renderer: SplashRenderer = {
    render(frame) {
      renderedFrames.push(frame);
    },
    clear() {
      renderedFrames.push("<cleared>");
    },
  };

  const result = await playStartupSplash({
    load: async (reportProgress) => {
      reportProgress({
        done: 1,
        total: 3,
        sectionLabel: "practice",
        categoryLabel: "sort",
        itemLabel: "Bubble sort",
      });
      reportProgress({
        done: 2,
        total: 3,
        sectionLabel: "quiz",
        categoryLabel: "arrays",
        itemLabel: "Array warmup",
      });
      reportProgress({
        done: 3,
        total: 3,
        sectionLabel: "exams",
        categoryLabel: "preset",
        itemLabel: "Standard exam (~ 45 min)",
      });

      return "ready";
    },
    splashOptions: {
      force: true,
      minTotalMs: 0,
      clock,
      renderer,
    },
  });

  const visibleFrames = renderedFrames.map((frame) => {
    return frame.replace(ANSI_ESCAPE_PATTERN, "");
  });

  assert.equal(result, "ready");
  assert.ok(visibleFrames.some((frame) => frame.includes("33%")));
  assert.ok(visibleFrames.some((frame) => frame.includes("67%")));
  assert.ok(visibleFrames.some((frame) => frame.includes("100%")));
  assert.ok(
    visibleFrames.some((frame) =>
      frame.includes("practice / sort - Bubble sort"),
    ),
  );
  assert.ok(
    visibleFrames.some((frame) =>
      frame.includes("quiz / arrays - Array warmup"),
    ),
  );
  assert.ok(
    visibleFrames.some((frame) =>
      frame.includes("exams / preset - Standard exam (~ 45 min)"),
    ),
  );
});

test("startup splash defaults to a minimum total duration of 1500ms", async () => {
  let currentTime = 0;

  const clock: SplashClock = {
    now: () => currentTime,
    sleep: async (ms) => {
      currentTime += ms;
    },
  };

  const renderer: SplashRenderer = {
    render() {},
    clear() {},
  };

  const result = await playStartupSplash({
    load: async () => "ready",
    splashOptions: {
      force: true,
      clock,
      renderer,
    },
  });

  assert.equal(result, "ready");
  assert.equal(currentTime, 1500);
});
