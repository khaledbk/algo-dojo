/**
 * Boot splash — a non-blocking, ≥1s playback of what is already in the
 * catalog DB. Layout: top 75% holds the centered logo + welcome banner,
 * bottom 25% holds a progress bar and a per-section status log.
 *
 * Never walks the filesystem; reads the in-memory Catalog only. Honors
 * `ALGORYTHMICS_NO_SPLASH=1` and non-TTY environments by no-oping.
 *
 */

import type { Catalog, CatalogSection } from "@/app/catalog/catalogReader";
import { SECTION_LABEL, type SectionName } from "@/app/catalog/sections";
import { readProjectJsonFileSync } from "@/app/runtime/project/assets";
import {
  LOGO_CHAR_HEIGHT,
  LOGO_CHAR_WIDTH,
  renderLogoFrame,
} from "@/app/shell/boot/logo";
import type { SplashClock, SplashRenderer } from "@/app/shell/boot/types";

type BootSplashOptions = {
  /** Minimum total playback (ms). Defaults to 1000. */
  minTotalMs?: number;
  /** Backwards-compatible alias for minTotalMs. */
  minDurationMs?: number;
  /** Minimum pacing per replay item (ms). Defaults to 10. */
  perItemFloorMs?: number;
  /** Extra hold when any section has skips. Defaults to 3000. */
  skipExtraMs?: number;
  /** Disable the splash and emit a one-line summary instead. */
  disable?: boolean;
  /** Override stdout — defaults to process.stdout. */
  stream?: NodeJS.WriteStream;
  /** Force the splash to play even outside a TTY (tests). */
  force?: boolean;
  /** Animation frame interval (ms). Defaults to 80ms (~12 fps). */
  frameIntervalMs?: number;
  /** Test seam: deterministic clock. */
  clock?: SplashClock;
  /** Test seam: custom renderer. */
  renderer?: SplashRenderer;
  /** Test seam: capture the headless summary instead of writing to stdout. */
  summaryWriter?: (line: string) => void;
};

const DEFAULT_MIN_TOTAL_MS = 1000;
const DEFAULT_PER_ITEM_FLOOR_MS = 10;
const DEFAULT_SKIP_EXTRA_MS = 3000;
const DEFAULT_FRAME_INTERVAL_MS = 80;

const ANSI_HIDE_CURSOR = "\x1b[?25l";
const ANSI_SHOW_CURSOR = "\x1b[?25h";
const ANSI_CLEAR = "\x1b[2J\x1b[H";
const ANSI_RESET = "\x1b[0m";
const ANSI_DIM = "\x1b[2m";
const ANSI_BOLD = "\x1b[1m";
const ANSI_CYAN = "\x1b[36m";
const ANSI_GREEN = "\x1b[32m";
const ANSI_YELLOW = "\x1b[33m";
const ANSI_GRAY = "\x1b[90m";
const ANSI_ESCAPE_PATTERN = new RegExp(String.raw`\u001b\[[0-9;]*m`, "g");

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

/** Center `text` in a region of `width` columns; returns the padded line. */
function center(text: string, width: number): string {
  const visible = text.replace(ANSI_ESCAPE_PATTERN, "");
  const pad = Math.max(0, Math.floor((width - visible.length) / 2));
  return " ".repeat(pad) + text;
}

function renderProgressBar(done: number, total: number, width: number): string {
  const safeTotal = Math.max(total, 1);
  const ratio = Math.min(1, done / safeTotal);
  const filled = Math.round(ratio * width);
  const bar = "█".repeat(filled) + "░".repeat(width - filled);
  return `${ANSI_CYAN}${bar}${ANSI_RESET}`;
}

function renderProgressPercent(done: number, total: number): string {
  const safeTotal = Math.max(total, 1);
  const ratio = Math.min(1, done / safeTotal);
  const percent = `${Math.round(ratio * 100)
    .toString()
    .padStart(3, " ")}%`;
  return `${ANSI_DIM}${percent}${ANSI_RESET}`;
}

function sectionGlyph(section: CatalogSection): string {
  if (section.skipped.length > 0) {
    return `${ANSI_YELLOW}✗${ANSI_RESET}`;
  }
  return `${ANSI_GREEN}✓${ANSI_RESET}`;
}

function renderSectionLine(section: CatalogSection): string {
  const label =
    SECTION_LABEL[section.section as SectionName] ?? section.section;
  const glyph = sectionGlyph(section);
  const count = section.count.toString().padStart(3, " ");
  const skipped =
    section.skipped.length > 0
      ? ` ${ANSI_YELLOW}· ${section.skipped.length}${ANSI_RESET}`
      : "";
  return `  ${glyph} ${label.padEnd(18)} ${count}${skipped}`;
}

function countReplayItems(catalog: Catalog): number {
  const total = catalog.sections.reduce((sum, section) => {
    return sum + section.count + section.skipped.length;
  }, 0);
  return Math.max(total, 1);
}

function buildSummaryLine(catalog: Catalog): string {
  const topicCount = catalog.sections.reduce(
    (sum, section) => sum + section.count,
    0,
  );
  return `Algorythmics catalog ready: ${catalog.sections.length} section(s), ${topicCount} topic(s).`;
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
  catalog: Catalog;
  version: string;
  topPercent: number;
};

function renderFrame(
  tick: number,
  ctx: FrameContext,
  doneSections: number,
): string {
  const lines: string[] = [];
  const topHeight = Math.max(8, Math.floor(ctx.height * ctx.topPercent));
  const visibleSections = ctx.catalog.sections.slice(
    0,
    Math.min(doneSections, ctx.catalog.sections.length),
  );
  const discoveredTopicCount = visibleSections.reduce(
    (sum, section) => sum + section.count,
    0,
  );

  // ── top: centered logo + welcome ──────────────────────────────────────
  const logo = renderLogoFrame(tick).split("\n");
  const logoBlockHeight = logo.length + 4; // logo + spacer + 2 caption lines
  const topPad = Math.max(0, Math.floor((topHeight - logoBlockHeight) / 2));

  for (let i = 0; i < topPad; i++) lines.push("");

  for (const row of logo) {
    lines.push(center(row, ctx.width));
  }
  lines.push("");
  lines.push(
    center(`${ANSI_BOLD}${ANSI_CYAN}Algorythmics${ANSI_RESET}`, ctx.width),
  );
  lines.push(
    center(
      `${ANSI_DIM}v${ctx.version} — discovered ${discoveredTopicCount} topic(s)${ANSI_RESET}`,
      ctx.width,
    ),
  );

  while (lines.length < topHeight) lines.push("");
  if (lines.length > topHeight) lines.length = topHeight;

  // ── bottom: progress + section log ───────────────────────────────────
  // Cap the bottom block to roughly the welcome caption width so the loader
  // stays compact and centered under the logo.
  const total = ctx.catalog.sections.length || 1;
  const captionWidth = Math.min(ctx.width, 40);
  const progressWidth = Math.max(12, captionWidth - 6);

  lines.push(
    center(`${ANSI_DIM}── loading catalog ──${ANSI_RESET}`, ctx.width),
  );
  lines.push(center(renderProgressPercent(doneSections, total), ctx.width));
  lines.push(
    center(renderProgressBar(doneSections, total, progressWidth), ctx.width),
  );
  lines.push("");

  const rotatingIndex =
    visibleSections.length > 0
      ? Math.floor(tick / 4) % visibleSections.length
      : -1;
  const currentLine =
    rotatingIndex >= 0
      ? renderSectionLine(visibleSections[rotatingIndex]!).replace(/^\s+/, "")
      : `${ANSI_GRAY}·${ANSI_RESET} ${ANSI_GRAY}…${ANSI_RESET}`;
  lines.push(center(currentLine, ctx.width));

  return lines.slice(0, ctx.height).join("\n");
}

/** Play the boot splash. Resolves after the animation completes (or instantly if skipped). */
export async function playBootSplash(
  catalog: Catalog,
  options: BootSplashOptions = {},
): Promise<void> {
  const stream = options.stream ?? process.stdout;
  if (shouldSkip(stream, options.disable === true, options.force === true)) {
    const writeSummary =
      options.summaryWriter ?? ((line: string) => stream.write(`${line}\n`));
    writeSummary(buildSummaryLine(catalog));
    return;
  }

  const minTotalMs =
    options.minTotalMs ?? options.minDurationMs ?? DEFAULT_MIN_TOTAL_MS;
  const perItemFloorMs = options.perItemFloorMs ?? DEFAULT_PER_ITEM_FLOOR_MS;
  const skipExtraMs = options.skipExtraMs ?? DEFAULT_SKIP_EXTRA_MS;
  const frameInterval = options.frameIntervalMs ?? DEFAULT_FRAME_INTERVAL_MS;
  const hasSkip = catalog.sections.some(
    (section) => section.skipped.length > 0,
  );
  const replayDurationMs =
    Math.max(minTotalMs, countReplayItems(catalog) * perItemFloorMs) +
    (hasSkip ? skipExtraMs : 0);
  const clock = options.clock ?? systemClock;
  const renderer = options.renderer ?? createStreamRenderer(stream);

  const width = Math.max(LOGO_CHAR_WIDTH + 4, stream.columns ?? 80);
  const height = Math.max(LOGO_CHAR_HEIGHT + 12, stream.rows ?? 24);
  const version = readAppVersion();

  const ctx: FrameContext = {
    width,
    height,
    catalog,
    version,
    topPercent: 0.75,
  };

  const totalSections = Math.max(catalog.sections.length, 1);
  const totalFrames = Math.max(
    Math.ceil(replayDurationMs / frameInterval),
    totalSections * 4,
  );
  const framesPerSection = Math.max(1, Math.floor(totalFrames / totalSections));

  if (options.renderer === undefined) {
    stream.write(ANSI_HIDE_CURSOR);
  }

  const started = clock.now();
  try {
    for (let frame = 0; frame < totalFrames; frame++) {
      const doneSections = Math.min(
        totalSections,
        Math.floor(frame / framesPerSection) + 1,
      );
      renderer.render(renderFrame(frame, ctx, doneSections));
      await clock.sleep(frameInterval);
    }
    const elapsed = clock.now() - started;
    if (elapsed < replayDurationMs) {
      await clock.sleep(replayDurationMs - elapsed);
    }
  } finally {
    renderer.clear();
  }
}
