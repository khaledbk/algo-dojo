#!/usr/bin/env tsx
/**
 * `npm run discover` — build-time catalog assembler (CLI).
 *
 * The build logic lives in `src/app/catalog/discoverBuild.ts` so tests can
 * import it. This file is the argv/stdout adapter.
 *
 * Flags:
 *   --strict   (default) any validation / resolve error exits non-zero.
 *   --lenient  bad files are skipped and recorded under section.skipped[].
 *   --list     write the catalog AND print one line per accepted topic.
 *
 * See ADR-0013.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { TOPIC_SOURCES } from "@/app/catalog/sources/index";
import { SECTIONS, type SectionName } from "@/app/catalog/sections";
import { DEFAULT_CATALOG_PATH } from "@/app/catalog/catalogReader";
import { buildCatalog, type DiscoverMode } from "@/app/catalog/discoverBuild";
import type { TopicSource } from "@/app/catalog/topicSource";

type Args = { mode: DiscoverMode; list: boolean };

function parseArgs(argv: string[]): Args {
  let mode: DiscoverMode = "strict";
  let list = false;
  for (const arg of argv.slice(2)) {
    if (arg === "--strict") mode = "strict";
    else if (arg === "--lenient") mode = "lenient";
    else if (arg === "--list") list = true;
    else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else {
      console.error(`discover: unknown argument "${arg}"`);
      printHelp();
      process.exit(2);
    }
  }
  return { mode, list };
}

function printHelp(): void {
  console.error(
    [
      "Usage: npm run discover [-- --strict|--lenient] [--list]",
      "",
      "Walks metadata/, validates every JSON, and writes",
      `${DEFAULT_CATALOG_PATH}.`,
      "",
      "  --strict   fail loudly on any invalid file (default)",
      "  --lenient  skip invalid files; record them under section.skipped[]",
      "  --list     also print one line per accepted topic",
    ].join("\n"),
  );
}

function assertSectionsKnown(sources: ReadonlyArray<TopicSource<unknown>>) {
  const known = new Set<SectionName>(SECTIONS);
  for (const source of sources) {
    if (!known.has(source.section as SectionName)) {
      throw new Error(
        `TopicSource registered with unknown section "${source.section}". Add it to SECTIONS in src/app/catalog/sections.ts.`,
      );
    }
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv);
  assertSectionsKnown(TOPIC_SOURCES);

  const { catalog, fatals } = await buildCatalog(
    TOPIC_SOURCES,
    args.mode,
    SECTIONS,
  );
  const { sections } = catalog;

  const outPath = resolve(process.cwd(), DEFAULT_CATALOG_PATH);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(catalog, null, 2)}\n`);

  const totals = sections.reduce(
    (acc, s) => ({
      items: acc.items + s.count,
      skipped: acc.skipped + s.skipped.length,
    }),
    { items: 0, skipped: 0 },
  );

  const header = `discover: ${totals.items} topic(s) across ${sections.length} section(s) in ${catalog.discoverDurationMs}ms`;
  console.log(header);
  for (const section of sections) {
    const skip =
      section.skipped.length > 0 ? ` (${section.skipped.length} skipped)` : "";
    console.log(`  · ${section.section.padEnd(16)} ${section.count}${skip}`);
  }

  if (args.list) {
    for (const section of sections) {
      for (const category of section.categories) {
        for (const item of category.items) {
          console.log(
            `    ${section.section}/${category.category}/${item.key}  ← ${item.source}`,
          );
        }
      }
    }
  }

  if (fatals.length > 0) {
    console.error(`\ndiscover: ${fatals.length} error(s)`);
    for (const fatal of fatals) {
      console.error(`  ✗ [${fatal.section}] ${fatal.source}: ${fatal.message}`);
    }
    process.exit(1);
  }

  if (totals.skipped > 0) {
    console.warn(`discover: ${totals.skipped} file(s) skipped (lenient mode)`);
  }
}

main().catch((error: unknown) => {
  console.error(
    "discover failed:",
    error instanceof Error ? (error.stack ?? error.message) : error,
  );
  process.exit(1);
});
