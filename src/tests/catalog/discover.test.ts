/**
 * Tests for the `discover` build pipeline
 *
 * Covers `buildSection`/`buildCatalog` via fake TopicSources and temp metadata
 * fixtures. Strict vs lenient, duplicate-key fatality, and resolveEntry
 * failures are all observable.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import {
  buildCatalog,
  buildSection,
  type DiscoverFatal,
} from "@/app/catalog/discoverBuild";
import {
  skipDiscoveryRecord,
  type MetadataRecord,
  type TopicSource,
} from "@/app/catalog/topicSource";
import type { Topic } from "@/app/types/topic";
import { TOPIC_GROUP, LEARNING_MODE } from "@/app/types/topic";

type Envelope = {
  key: string;
  category: string;
  label: string;
  module?: string | null;
  meta?: { order?: number };
};

function makeFakeSource(opts: {
  section: string;
  root: string;
  resolveThrows?: boolean;
  skipCategory?: string;
}): TopicSource<Envelope> {
  return {
    section: opts.section,
    metadataRoot: opts.root,
    metadataGlob: "**/*.json",
    validate(raw, source): Envelope {
      if (typeof raw !== "object" || raw === null) {
        throw new Error(`${source}: not an object`);
      }
      const r = raw as Record<string, unknown>;
      for (const field of ["key", "category", "label"] as const) {
        if (typeof r[field] !== "string") {
          throw new Error(`${source}: missing field "${field}"`);
        }
      }
      if (opts.skipCategory !== undefined && r.category === opts.skipCategory) {
        skipDiscoveryRecord(`${source}: belongs to another source`);
      }
      return {
        key: r.key as string,
        category: r.category as string,
        label: r.label as string,
        module: (r.module as string | null | undefined) ?? null,
        meta: (r.meta as { order?: number } | undefined) ?? undefined,
      };
    },
    async resolveEntry(record): Promise<void> {
      if (opts.resolveThrows) {
        throw new Error(`resolveEntry refused ${record.source}`);
      }
    },
    toTopic(record: MetadataRecord<Envelope>): Topic {
      return {
        key: record.key,
        label: record.label,
        group: TOPIC_GROUP.algorithms,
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
}

function setupFixture(): { dir: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "discover-test-"));
  return {
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

function writeJson(file: string, body: unknown): void {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, JSON.stringify(body, null, 2));
}

test("buildSection accepts valid metadata and groups by category", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "fake");
    writeJson(join(metaRoot, "sort", "bubble.json"), {
      key: "bubble",
      category: "sort",
      label: "Bubble Sort",
    });
    writeJson(join(metaRoot, "sort", "quick.json"), {
      key: "quick",
      category: "sort",
      label: "Quick Sort",
    });
    writeJson(join(metaRoot, "search", "binary.json"), {
      key: "binary",
      category: "search",
      label: "Binary Search",
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "strict", fatals, dir);

    assert.equal(fatals.length, 0);
    assert.equal(section.section, "measured");
    assert.equal(section.count, 3);
    assert.equal(section.categories.length, 2);
    assert.deepEqual(
      section.categories.map((c) => c.category),
      ["search", "sort"],
    );
    assert.deepEqual(
      section.categories[1].items.map((i) => i.key),
      ["bubble", "quick"],
    );
  } finally {
    cleanup();
  }
});

test("buildSection in strict mode records malformed file as fatal", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "fake");
    writeJson(join(metaRoot, "good.json"), {
      key: "ok",
      category: "x",
      label: "OK",
    });
    writeJson(join(metaRoot, "bad.json"), {
      key: 42, // wrong type
      category: "x",
      label: "Bad",
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "strict", fatals, dir);

    assert.equal(section.count, 1);
    assert.equal(section.skipped.length, 0);
    assert.equal(fatals.length, 1);
    assert.match(fatals[0].message, /missing field "key"/);
    assert.equal(fatals[0].section, "measured");
  } finally {
    cleanup();
  }
});

test("buildSection in lenient mode records malformed file as skipped", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "fake");
    writeJson(join(metaRoot, "good.json"), {
      key: "ok",
      category: "x",
      label: "OK",
    });
    writeJson(join(metaRoot, "bad.json"), { not: "valid" });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "lenient", fatals, dir);

    assert.equal(fatals.length, 0);
    assert.equal(section.count, 1);
    assert.equal(section.skipped.length, 1);
    assert.match(section.skipped[0].message, /missing field/);
  } finally {
    cleanup();
  }
});

test("buildSection treats duplicate (category, key) as fatal even in lenient", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "fake");
    writeJson(join(metaRoot, "a.json"), {
      key: "dup",
      category: "sort",
      label: "First",
    });
    writeJson(join(metaRoot, "b.json"), {
      key: "dup",
      category: "sort",
      label: "Second",
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "lenient", fatals, dir);

    assert.equal(section.count, 1);
    assert.equal(fatals.length, 1);
    assert.match(fatals[0].message, /duplicate key "dup"/);
  } finally {
    cleanup();
  }
});

test("buildSection ignores intentionally skipped records under a shared root", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "algorithms");
    writeJson(join(metaRoot, "sort", "bubble.json"), {
      key: "bubble",
      category: "sort",
      label: "Bubble Sort",
    });
    writeJson(join(metaRoot, "strings", "is-palindrome.json"), {
      key: "is-palindrome",
      category: "strings",
      label: "Is Palindrome",
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
      skipCategory: "strings",
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "strict", fatals, dir);

    assert.equal(fatals.length, 0);
    assert.equal(section.skipped.length, 0);
    assert.equal(section.count, 1);
    assert.deepEqual(
      section.categories.map((category) => category.category),
      ["sort"],
    );
  } finally {
    cleanup();
  }
});

test("buildSection preserves authored item order from metadata", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "algorithms");
    writeJson(join(metaRoot, "sort", "bubble.json"), {
      key: "bubble-sort",
      category: "sort",
      label: "Bubble Sort",
      meta: { order: 20 },
    });
    writeJson(join(metaRoot, "sort", "insertion.json"), {
      key: "insertion-sort",
      category: "sort",
      label: "Insertion Sort",
      meta: { order: 10 },
    });
    writeJson(join(metaRoot, "search", "linear.json"), {
      key: "linear-search",
      category: "search",
      label: "Linear Search",
      meta: { order: 100 },
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
    });
    const fatals: DiscoverFatal[] = [];
    const section = await buildSection(source, "strict", fatals, dir);

    assert.equal(fatals.length, 0);
    assert.deepEqual(
      section.categories.map((category) => category.category),
      ["sort", "search"],
    );
    assert.deepEqual(
      section.categories[0].items.map((item) => item.key),
      ["insertion-sort", "bubble-sort"],
    );
  } finally {
    cleanup();
  }
});

test("buildSection routes resolveEntry failures through the mode policy", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const metaRoot = join(dir, "metadata", "fake");
    writeJson(join(metaRoot, "a.json"), {
      key: "k",
      category: "c",
      label: "L",
    });

    const source = makeFakeSource({
      section: "measured",
      root: relative(dir, metaRoot),
      resolveThrows: true,
    });

    const strictFatals: DiscoverFatal[] = [];
    const strictSection = await buildSection(
      source,
      "strict",
      strictFatals,
      dir,
    );
    assert.equal(strictSection.count, 0);
    assert.equal(strictFatals.length, 1);
    assert.match(strictFatals[0].message, /resolveEntry refused/);

    const lenientFatals: DiscoverFatal[] = [];
    const lenientSection = await buildSection(
      source,
      "lenient",
      lenientFatals,
      dir,
    );
    assert.equal(lenientSection.count, 0);
    assert.equal(lenientFatals.length, 0);
    assert.equal(lenientSection.skipped.length, 1);
  } finally {
    cleanup();
  }
});

test("buildCatalog stamps version + folds sections in the requested order", async () => {
  const { dir, cleanup } = setupFixture();
  try {
    const a = join(dir, "metadata", "a");
    const b = join(dir, "metadata", "b");
    writeJson(join(a, "x.json"), { key: "x", category: "c", label: "X" });
    writeJson(join(b, "y.json"), { key: "y", category: "c", label: "Y" });

    const sourceA = makeFakeSource({
      section: "patterns",
      root: relative(dir, a),
    });
    const sourceB = makeFakeSource({
      section: "quiz",
      root: relative(dir, b),
    });
    const { catalog, fatals } = await buildCatalog(
      [sourceA, sourceB],
      "strict",
      ["quiz", "patterns"], // explicit order
      dir,
    );

    assert.equal(fatals.length, 0);
    assert.equal(catalog.version, 1);
    assert.equal(catalog.sections.length, 2);
    assert.equal(catalog.sections[0].section, "quiz");
    assert.equal(catalog.sections[1].section, "patterns");
    assert.ok(catalog.generatedAt.length > 0);
    assert.ok(catalog.discoverDurationMs >= 0);
  } finally {
    cleanup();
  }
});
