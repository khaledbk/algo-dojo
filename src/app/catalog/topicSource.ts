/**
 * TopicSource — the contract every catalog section implements.
 *
 * One TopicSource per section (measured, practice, data-structures, patterns,
 * quiz, assessment, challenges, exams). The `discover` script (build-time) calls
 * `validate` + `resolveEntry` on every metadata file under `metadataRoot` and
 * writes the result to `catalog.generated.json`. The runtime `CatalogReader`
 * loads that artifact and calls `toTopic` on each record to feed the menu.
 *
 */

import type { Topic } from "@/app/types/topic";

class DiscoverySkip extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscoverySkip";
  }
}

export const skipDiscoveryRecord = (message: string): never => {
  throw new DiscoverySkip(message);
};

export const isDiscoverySkip = (error: unknown): error is DiscoverySkip => {
  return error instanceof DiscoverySkip;
};

/** One validated metadata record discovered under a section's metadataRoot. */
export type MetadataRecord<TMeta> = {
  /** Repo-relative path of the metadata JSON file. */
  source: string;
  /** Intermediate group under the section, e.g. "sort", "trees", "gof". */
  category: string;
  /** Unique key within a (section, category). */
  key: string;
  /** Human-facing label shown in the menu. */
  label: string;
  /** Repo-relative path of the source module referenced by `meta.entry`. Null for pure-data sections (knowledge, exams). */
  modulePath: string | null;
  /** Section-specific payload (validated against the section schema). */
  meta: TMeta;
};

export interface TopicSource<TMeta> {
  /** Section identifier — must be one of the well-known section strings. */
  readonly section: string;
  /** Repo-relative root inside `metadata/` (e.g. "metadata/patterns"). */
  readonly metadataRoot: string;
  /** Glob pattern under metadataRoot — typically "*.json" or "**\/*.json". */
  readonly metadataGlob: string;
  /**
   * Validate one raw parsed JSON file. Must throw on failure (any thrown error
   * is captured by the discover script and recorded as a skip in lenient mode
   * or a fatal error in strict mode). Throw `DiscoverySkip` when the file is
   * structurally valid but belongs to another source sharing the same root.
   */
  validate(raw: unknown, source: string): TMeta;
  /**
   * Resolve the source module referenced by the metadata (e.g. import-check
   * that `meta.entry` is exported by `modulePath`). Called at discover time
   * only; throws on failure with a developer-facing message.
   */
  resolveEntry(record: MetadataRecord<TMeta>): Promise<void>;
  /** Turn a validated record into a runtime Topic. Called by CatalogReader. */
  toTopic(record: MetadataRecord<TMeta>): Topic;
}
