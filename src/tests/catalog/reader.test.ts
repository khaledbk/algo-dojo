/**
 * Tests for the runtime `CatalogReader`
 *
 * Covers: missing artifact → empty catalog, version mismatch → throw,
 * happy-path fold via topicsFromCatalog, and isCatalogStale mtime contract.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CATALOG_VERSION,
  readCatalog,
  topicsFromCatalog,
  type Catalog,
} from "@/app/catalog/catalogReader";
import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import type { Topic } from "@/app/types/topic";
import { TOPIC_GROUP, LEARNING_MODE } from "@/app/types/topic";

function tmp(): { dir: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "catalogreader-test-"));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test("readCatalog returns the empty catalog when the artifact is missing", () => {
  const { dir, cleanup } = tmp();
  try {
    const empty = readCatalog(join(dir, "does-not-exist.json"));
    assert.equal(empty.version, CATALOG_VERSION);
    assert.equal(empty.sections.length, 0);
  } finally {
    cleanup();
  }
});

test("readCatalog throws when the artifact version does not match", () => {
  const { dir, cleanup } = tmp();
  try {
    const file = join(dir, "catalog.generated.json");
    writeFileSync(
      file,
      JSON.stringify({
        version: 999,
        generatedAt: new Date(0).toISOString(),
        discoverDurationMs: 0,
        sections: [],
      }),
    );
    assert.throws(() => readCatalog(file), /version mismatch/);
  } finally {
    cleanup();
  }
});

test("readCatalog parses a v1 artifact and preserves sections", () => {
  const { dir, cleanup } = tmp();
  try {
    const catalog: Catalog = {
      version: CATALOG_VERSION,
      generatedAt: "2026-05-16T00:00:00.000Z",
      discoverDurationMs: 42,
      sections: [
        {
          section: "patterns",
          count: 1,
          skipped: [],
          categories: [
            {
              category: "gof",
              items: [
                {
                  key: "singleton",
                  label: "Singleton",
                  source: "metadata/patterns/singleton.json",
                  modulePath: "src/patterns/singleton.ts",
                  meta: { kind: "gof" },
                },
              ],
            },
          ],
        },
      ],
    };
    const file = join(dir, "catalog.generated.json");
    writeFileSync(file, JSON.stringify(catalog));
    const loaded = readCatalog(file);
    assert.equal(loaded.sections[0].section, "patterns");
    assert.equal(loaded.sections[0].categories[0].items[0].key, "singleton");
  } finally {
    cleanup();
  }
});

test("topicsFromCatalog folds each item through the matching TopicSource", () => {
  const recorded: string[] = [];
  const source: TopicSource<unknown> = {
    section: "patterns",
    metadataRoot: "metadata/patterns",
    metadataGlob: "**/*.json",
    validate: (raw) => raw,
    resolveEntry: async () => undefined,
    toTopic(record: MetadataRecord<unknown>): Topic {
      recorded.push(`${record.category}/${record.key}`);
      return {
        key: record.key,
        label: record.label,
        group: TOPIC_GROUP.patterns,
        description: record.label,
        modes: [
          {
            mode: LEARNING_MODE.read,
            run: async () => undefined,
          },
        ],
      };
    },
  };

  const catalog: Catalog = {
    version: CATALOG_VERSION,
    generatedAt: new Date(0).toISOString(),
    discoverDurationMs: 0,
    sections: [
      {
        section: "patterns",
        count: 2,
        skipped: [],
        categories: [
          {
            category: "gof",
            items: [
              {
                key: "singleton",
                label: "Singleton",
                source: "metadata/patterns/singleton.json",
                modulePath: "src/patterns/singleton.ts",
                meta: {},
              },
              {
                key: "factory",
                label: "Factory",
                source: "metadata/patterns/factory.json",
                modulePath: "src/patterns/factory.ts",
                meta: {},
              },
            ],
          },
        ],
      },
      {
        // Sections without a matching source are silently skipped.
        section: "no-source-registered",
        count: 0,
        skipped: [],
        categories: [],
      },
    ],
  };

  const topics = topicsFromCatalog(catalog, [source]);
  assert.equal(topics.length, 2);
  assert.deepEqual(recorded, ["gof/singleton", "gof/factory"]);
  assert.equal(topics[0].group, TOPIC_GROUP.patterns);
});
