import assert from "node:assert/strict";
import test from "node:test";
import { readCatalog } from "@/app/catalog/catalogReader";
import {
  formatStartupProgressLine,
  loadStartupSnapshot,
} from "@/app/shell/startup";

const countCatalogItems = (): number => {
  const catalog = readCatalog();
  return catalog.sections.reduce((sum, section) => {
    return (
      sum +
      section.categories.reduce((categorySum, category) => {
        return categorySum + category.items.length;
      }, 0)
    );
  }, 0);
};

test("startup snapshot indexes catalog items and logs welcome plus preflight lines", async () => {
  const progressEvents: Array<{
    done: number;
    total: number;
    sectionLabel: string;
    categoryLabel?: string;
    itemLabel: string;
  }> = [];

  const snapshot = await loadStartupSnapshot({
    env: {
      AI_REVIEW_ENABLED: "false",
    },
    onProgress(event) {
      progressEvents.push(event);
    },
  });

  const expectedTotal = Math.max(1, countCatalogItems() + 1);

  assert.equal(progressEvents.length, expectedTotal);
  assert.equal(progressEvents.at(-1)?.done, expectedTotal);
  assert.equal(progressEvents.at(-1)?.total, expectedTotal);
  assert.match(progressEvents.at(-1)?.sectionLabel ?? "", /ai/i);
  assert.match(progressEvents.at(-1)?.categoryLabel ?? "", /preflight/i);
  assert.ok(
    progressEvents
      .slice(0, -1)
      .every((event) => event.categoryLabel !== undefined),
  );
  assert.match(formatStartupProgressLine(progressEvents[0]!), /.+\/.+ - .+/);
  assert.ok(snapshot.topics.length > 0);
  assert.ok(snapshot.groupedTopics.size > 0);
  assert.match(snapshot.activityLogLines.join("\n"), /Run the algorithm/i);
  assert.match(
    snapshot.activityLogLines.join("\n"),
    /LLM reachable: BYPASSED/i,
  );
  assert.match(snapshot.activityLogLines.join("\n"), /AI review is disabled/i);
});
