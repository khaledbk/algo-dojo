import {
  LOGO_CHAR_HEIGHT,
  LOGO_CHAR_WIDTH,
  renderLogoFrame,
} from "@/app/shell/boot/logo";
import { readProjectJsonFileSync } from "@/app/runtime/project/assets";
import type { SplashClock, SplashRenderer } from "@/app/shell/boot/types";
import {
  formatStartupProgressLine,
  type StartupProgressEvent,
} from "@/app/shell/startup";

type StartupSplashOptions = {
  minTotalMs?: number;
  disable?: boolean;
  stream?: NodeJS.WriteStream;
  force?: boolean;
  clock?: SplashClock;
  renderer?: SplashRenderer;
  summaryWriter?: (line: string) => void;
};

type StartupSplashState = StartupProgressEvent & {
  recentLines: string[];
};

const DEFAULT_MIN_TOTAL_MS = 1500;

const ANSI_HIDE_CURSOR = "\x1b[?25l";
const ANSI_SHOW_CURSOR = "\x1b[?25h";
const ANSI_CLEAR = "\x1b[2J\x1b[H";
const ANSI_RESET = "\x1b[0m";
const ANSI_DIM = "\x1b[2m";
const ANSI_BOLD = "\x1b[1m";
const ANSI_BLACK = "\x1b[30m";
const ANSI_WHITE = "\x1b[97m";
const ANSI_CYAN = "\x1b[36m";
const ANSI_CYAN_BG = "\x1b[46m";
const ANSI_GRAY = "\x1b[90m";
const ANSI_GRAY_BG = "\x1b[100m";
const ANSI_YELLOW = "\x1b[33m";
const ANSI_ESCAPE_PATTERN = new RegExp(String.raw`\u001b\[[0-9;]*m`, "g");
const MIN_PROGRESS_STEP_MS = 8;
const MAX_PROGRESS_STEP_MS = 40;
const MAX_RECENT_PROGRESS_LINES = 5;

const systemClock: SplashClock = {
  now: () => Date.now(),
  sleep(ms) {
    return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
  },
};

function shouldSkip(
  stream: NodeJS.WriteStream,
  disable: boolean,
  force: boolean,
): boolean {
  if (disable) return true;
  if (force) return false;
  if (process.env["ALGORYTHMICS_NO_SPLASH"] === "1") return true;
  if (!stream.isTTY) return true;
  return false;
}

function readAppVersion(): string {
  try {
    const pkg = readProjectJsonFileSync<{ version?: string }>("package.json");
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function center(text: string, width: number): string {
  const visible = text.replace(ANSI_ESCAPE_PATTERN, "");
  const pad = Math.max(0, Math.floor((width - visible.length) / 2));
  return " ".repeat(pad) + text;
}

function truncatePlainText(text: string, width: number): string {
  if (width <= 0 || text.length <= width) {
    return text;
  }

  if (width <= 3) {
    return text.slice(0, width);
  }

  return `${text.slice(0, width - 3)}...`;
}

function renderProgressBar(done: number, total: number, width: number): string {
  const safeTotal = Math.max(total, 1);
  const safeWidth = Math.max(width, 8);
  const ratio = Math.min(1, done / safeTotal);
  const filled = Math.round(ratio * safeWidth);
  const percent = `${Math.round(ratio * 100)}%`;
  const textStart = Math.max(0, Math.floor((safeWidth - percent.length) / 2));

  let output = "";

  for (let index = 0; index < safeWidth; index += 1) {
    const isFilled = index < filled;
    const textIndex = index - textStart;
    const textChar =
      textIndex >= 0 && textIndex < percent.length ? percent[textIndex] : " ";

    output +=
      (isFilled ? ANSI_CYAN_BG : ANSI_GRAY_BG) +
      (textChar === " " ? "" : isFilled ? ANSI_BLACK : ANSI_WHITE) +
      ANSI_BOLD +
      textChar +
      ANSI_RESET;
  }

  return output;
}

function createStreamRenderer(stream: NodeJS.WriteStream): SplashRenderer {
  return {
    render(frame) {
      stream.write(ANSI_CLEAR + frame);
    },
    clear() {
      stream.write(ANSI_RESET + ANSI_SHOW_CURSOR + "\n");
      stream.write(ANSI_CLEAR);
    },
  };
}

type FrameContext = {
  width: number;
  height: number;
  version: string;
  topPercent: number;
};

function renderFrame(
  tick: number,
  ctx: FrameContext,
  state: StartupSplashState,
): string {
  const lines: string[] = [];
  const topHeight = Math.max(8, Math.floor(ctx.height * ctx.topPercent));
  const logo = renderLogoFrame(tick).split("\n");
  const logoBlockHeight = logo.length + 4;
  const topPad = Math.max(0, Math.floor((topHeight - logoBlockHeight) / 2));

  for (let index = 0; index < topPad; index += 1) lines.push("");

  for (const row of logo) {
    lines.push(center(row, ctx.width));
  }
  lines.push("");
  lines.push(
    center(`${ANSI_BOLD}${ANSI_CYAN}Algorythmics${ANSI_RESET}`, ctx.width),
  );
  lines.push(center(`${ANSI_DIM}v${ctx.version}`, ctx.width));
  lines.push("");
  lines.push(
    center(
      `${state.done}/${state.total} startup item(s)${ANSI_RESET}`,
      ctx.width,
    ),
  );

  while (lines.length < topHeight) lines.push("");
  if (lines.length > topHeight) lines.length = topHeight;

  const captionWidth = Math.min(ctx.width, 56);
  const progressWidth = Math.max(18, captionWidth - 4);
  const footerReservedLines = 3;
  const recentLineCapacity = Math.max(
    1,
    ctx.height - topHeight - footerReservedLines,
  );

  lines.push(center(`${ANSI_DIM}── Loading ──${ANSI_RESET}`, ctx.width));
  lines.push(
    center(
      renderProgressBar(state.done, state.total, progressWidth),
      ctx.width,
    ),
  );
  lines.push("");

  const recentLines = state.recentLines.slice(-Math.min(5, recentLineCapacity));
  for (const [index, line] of recentLines.entries()) {
    const trimmedLine = truncatePlainText(line, ctx.width - 4);
    const styledLine =
      index === recentLines.length - 1
        ? `${ANSI_YELLOW}${trimmedLine}${ANSI_RESET}`
        : `${ANSI_GRAY}${trimmedLine}${ANSI_RESET}`;
    lines.push(center(styledLine, ctx.width));
  }

  return lines.slice(0, ctx.height).join("\n");
}

export async function playStartupSplash<T>(options: {
  load: (reportProgress: (event: StartupProgressEvent) => void) => Promise<T>;
  splashOptions?: StartupSplashOptions;
}): Promise<T> {
  const splashOptions = options.splashOptions ?? {};
  const stream = splashOptions.stream ?? process.stdout;

  if (
    shouldSkip(
      stream,
      splashOptions.disable === true,
      splashOptions.force === true,
    )
  ) {
    return options.load(() => {});
  }

  const clock = splashOptions.clock ?? systemClock;
  const renderer = splashOptions.renderer ?? createStreamRenderer(stream);
  const width = Math.max(LOGO_CHAR_WIDTH + 4, stream.columns ?? 80);
  const height = Math.max(LOGO_CHAR_HEIGHT + 12, stream.rows ?? 24);
  const started = clock.now();
  let tick = 0;

  const ctx: FrameContext = {
    width,
    height,
    version: readAppVersion(),
    topPercent: 0.66,
  };

  const state: StartupSplashState = {
    done: 0,
    total: 1,
    sectionLabel: "startup",
    categoryLabel: "runtime index",
    itemLabel: "Preparing runtime index",
    recentLines: ["startup / runtime index - preparing runtime index"],
  };

  const pendingEvents: StartupProgressEvent[] = [];
  let drainPromise: Promise<void> | undefined;

  const render = () => {
    tick += 1;
    renderer.render(renderFrame(tick, ctx, state));
  };

  const progressStepMs = (total: number): number => {
    const baseline = Math.floor(
      (splashOptions.minTotalMs ?? DEFAULT_MIN_TOTAL_MS) / Math.max(total, 1),
    );
    return Math.min(
      MAX_PROGRESS_STEP_MS,
      Math.max(MIN_PROGRESS_STEP_MS, baseline),
    );
  };

  const applyProgress = (event: StartupProgressEvent) => {
    state.done = event.done;
    state.total = event.total;
    state.sectionLabel = event.sectionLabel;
    state.categoryLabel = event.categoryLabel;
    state.itemLabel = event.itemLabel;
    state.recentLines = [
      ...state.recentLines,
      formatStartupProgressLine(event),
    ].slice(-MAX_RECENT_PROGRESS_LINES);
    render();
  };

  const drainProgressQueue = (): Promise<void> => {
    if (drainPromise !== undefined) {
      return drainPromise;
    }

    drainPromise = (async () => {
      while (pendingEvents.length > 0) {
        const event = pendingEvents.shift();
        if (event === undefined) {
          break;
        }

        applyProgress(event);

        if (pendingEvents.length > 0) {
          await clock.sleep(progressStepMs(event.total));
        }
      }
    })().finally(() => {
      drainPromise = undefined;
      if (pendingEvents.length > 0) {
        void drainProgressQueue();
      }
    });

    return drainPromise;
  };

  const reportProgress = (event: StartupProgressEvent) => {
    pendingEvents.push(event);
    void drainProgressQueue();
  };

  if (options.splashOptions?.renderer === undefined) {
    stream.write(ANSI_HIDE_CURSOR);
  }

  render();

  try {
    const result = await options.load(reportProgress);
    while (pendingEvents.length > 0 || drainPromise !== undefined) {
      await (drainPromise ?? drainProgressQueue());
    }
    const elapsed = clock.now() - started;
    const minTotalMs = splashOptions.minTotalMs ?? DEFAULT_MIN_TOTAL_MS;
    if (elapsed < minTotalMs) {
      await clock.sleep(minTotalMs - elapsed);
    }
    return result;
  } finally {
    renderer.clear();
  }
}
