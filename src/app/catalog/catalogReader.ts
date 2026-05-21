/**
 * CatalogReader — runtime side of the catalog pipeline.
 *
 * Reads `catalog.generated.json` (built by `npm run discover`) and exposes a
 * pure-data view of every discovered topic. The runtime never walks the
 * filesystem; the artifact is the single source of truth at boot.
 *
 */

import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import {
  hasProjectAsset,
  readProjectTextFileSync,
} from "@/app/runtime/project/assets";
import type { Topic } from "@/app/types/topic";

export const CATALOG_VERSION = 1;
export const DEFAULT_CATALOG_PATH = "src/app/catalog/catalog.generated.json";

/** One validated topic record as stored in catalog.generated.json. */
export type CatalogItem = {
  key: string;
  label: string;
  source: string;
  modulePath: string | null;
  order?: number;
  meta: unknown;
};

export type CatalogCategory = {
  category: string;
  items: CatalogItem[];
};

export type CatalogSection = {
  section: string;
  count: number;
  skipped: { source: string; message: string }[];
  categories: CatalogCategory[];
};

export type Catalog = {
  version: number;
  generatedAt: string;
  discoverDurationMs: number;
  sections: CatalogSection[];
};

export type CatalogTopicLoadEvent = {
  section: string;
  category: string;
  key: string;
  label: string;
  source: string;
};

const EMPTY_CATALOG: Catalog = {
  version: CATALOG_VERSION,
  generatedAt: new Date(0).toISOString(),
  discoverDurationMs: 0,
  sections: [],
};

/**
 * Load the catalog artifact synchronously. Returns an empty catalog (not an
 * error) when the file does not exist — boots in CI / first-clone scenarios
 * are graceful; the `pre*` npm hooks will rebuild it on the next run.
 */
export function readCatalog(path: string = DEFAULT_CATALOG_PATH): Catalog {
  if (!hasProjectAsset(path)) {
    return EMPTY_CATALOG;
  }
  const raw = readProjectTextFileSync(path);
  const parsed = JSON.parse(raw) as Catalog;
  if (parsed.version !== CATALOG_VERSION) {
    throw new Error(
      `catalog.generated.json version mismatch: expected ${CATALOG_VERSION}, found ${parsed.version}. Run \`npm run discover\` to rebuild.`,
    );
  }
  return parsed;
}

/**
 * Fold a Catalog through registered TopicSources into a flat Topic[] suitable
 * for the existing topics.ts aggregator.
 */
export function topicsFromCatalog(
  catalog: Catalog,
  sources: readonly TopicSource<unknown>[],
  onTopicLoaded?: (event: CatalogTopicLoadEvent) => void,
): Topic[] {
  const bySection = new Map<string, TopicSource<unknown>>();
  for (const src of sources) bySection.set(src.section, src);

  const topics: Topic[] = [];
  for (const section of catalog.sections) {
    const source = bySection.get(section.section);
    if (source === undefined) continue;
    for (const category of section.categories) {
      for (const item of category.items) {
        const record: MetadataRecord<unknown> = {
          source: item.source,
          category: category.category,
          key: item.key,
          label: item.label,
          modulePath: item.modulePath,
          meta: item.meta,
        };
        onTopicLoaded?.({
          section: section.section,
          category: category.category,
          key: item.key,
          label: item.label,
          source: item.source,
        });
        topics.push(source.toTopic(record));
      }
    }
  }
  return topics;
}
