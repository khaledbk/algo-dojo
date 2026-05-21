/**
 * discoverBuild — the testable core of the `npm run discover` pipeline.
 *
 * Lives under `src/` so tsc + tests can import it. The thin CLI wrapper at
 * `scripts/discover.ts` re-exports these and wires them to argv + stdout.
 *
 *
 */

import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { relative, resolve } from "node:path";
import fg from "fast-glob";
import {
  CATALOG_VERSION,
  type Catalog,
  type CatalogItem,
  type CatalogSection,
} from "@/app/catalog/catalogReader";
import {
  isDiscoverySkip,
  type MetadataRecord,
  type TopicSource,
} from "@/app/catalog/topicSource";

export type DiscoverMode = "strict" | "lenient";

export type DiscoverFatal = {
  source: string;
  section: string;
  message: string;
};

type OrderedCatalogItem = CatalogItem & {
  order?: number;
};

const getItemOrder = (envelope: unknown): number | undefined => {
  if (typeof envelope !== "object" || envelope === null) {
    return undefined;
  }

  const order = (envelope as { meta?: { order?: unknown } }).meta?.order;
  return Number.isInteger(order) ? (order as number) : undefined;
};

const compareCatalogItems = (
  left: OrderedCatalogItem,
  right: OrderedCatalogItem,
): number => {
  const leftOrder = left.order ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = right.order ?? Number.MAX_SAFE_INTEGER;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  return left.key.localeCompare(right.key);
};

export async function buildSection(
  source: TopicSource<unknown>,
  mode: DiscoverMode,
  fatals: DiscoverFatal[],
  cwd: string = process.cwd(),
): Promise<CatalogSection> {
  const root = resolve(cwd, source.metadataRoot);
  const files = await fg(source.metadataGlob, {
    cwd: root,
    onlyFiles: true,
    ignore: ["_schemas/**", "**/README.md"],
  });

  const byCategory = new Map<string, Map<string, OrderedCatalogItem>>();
  const skipped: { source: string; message: string }[] = [];

  for (const rel of files.sort()) {
    const absolute = resolve(root, rel);
    const repoRel = relative(cwd, absolute);
    try {
      const raw = JSON.parse(readFileSync(absolute, "utf8")) as unknown;
      const envelope = source.validate(raw, repoRel);
      const env = envelope as {
        key: string;
        category: string;
        label: string;
        module?: string | null;
      };
      const record: MetadataRecord<unknown> = {
        source: repoRel,
        category: env.category,
        key: env.key,
        label: env.label,
        modulePath: env.module ?? null,
        meta: envelope,
      };
      await source.resolveEntry(record);

      let bucket = byCategory.get(record.category);
      if (bucket === undefined) {
        bucket = new Map();
        byCategory.set(record.category, bucket);
      }
      const existing = bucket.get(record.key);
      if (existing !== undefined) {
        // Duplicate keys are ALWAYS fatal — even in lenient mode —
        fatals.push({
          source: repoRel,
          section: source.section,
          message: `duplicate key "${record.key}" in (${source.section}, ${record.category}) — already declared by ${existing.source}`,
        });
        continue;
      }
      bucket.set(record.key, {
        key: record.key,
        label: record.label,
        source: record.source,
        modulePath: record.modulePath,
        order: getItemOrder(envelope),
        meta: record.meta,
      });
    } catch (error) {
      if (isDiscoverySkip(error)) {
        continue;
      }

      const message = error instanceof Error ? error.message : String(error);
      if (mode === "strict") {
        fatals.push({ source: repoRel, section: source.section, message });
      } else {
        skipped.push({ source: repoRel, message });
      }
    }
  }

  const categories = [...byCategory.entries()]
    .map(([category, items]) => {
      const orderedItems = [...items.values()].sort(compareCatalogItems);
      return {
        category,
        order: orderedItems[0]?.order ?? Number.MAX_SAFE_INTEGER,
        items: orderedItems,
      };
    })
    .sort((left, right) => {
      if (left.order !== right.order) {
        return left.order - right.order;
      }

      return left.category.localeCompare(right.category);
    })
    .map(({ category, items }) => ({ category, items }));

  const count = categories.reduce((sum, c) => sum + c.items.length, 0);

  return { section: source.section, count, skipped, categories };
}

export async function buildCatalog(
  sources: ReadonlyArray<TopicSource<unknown>>,
  mode: DiscoverMode = "strict",
  sectionOrder: readonly string[] = [],
  cwd: string = process.cwd(),
): Promise<{ catalog: Catalog; fatals: DiscoverFatal[] }> {
  const started = performance.now();
  const fatals: DiscoverFatal[] = [];
  const sections: CatalogSection[] = [];
  const order =
    sectionOrder.length > 0 ? sectionOrder : sources.map((s) => s.section);

  for (const sectionName of order) {
    const source = sources.find((s) => s.section === sectionName);
    if (source === undefined) continue;
    sections.push(await buildSection(source, mode, fatals, cwd));
  }

  const catalog: Catalog = {
    version: CATALOG_VERSION,
    generatedAt: new Date().toISOString(),
    discoverDurationMs: Math.round(performance.now() - started),
    sections,
  };
  return { catalog, fatals };
}
