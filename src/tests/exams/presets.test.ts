import assert from "node:assert/strict";
import test from "node:test";

import { buildAllTopics } from "@/app/catalog/topics";
import { readCatalog } from "@/app/catalog/catalogReader";
import { EXAM_PRESETS } from "@/app/flows/modes/exam";
import { LEARNING_MODE, TOPIC_GROUP } from "@/app/types/topic";

const countSectionItems = (sectionName: string): number => {
  const section = readCatalog().sections.find(
    (entry) => entry.section === sectionName,
  );
  return (
    section?.categories.reduce(
      (sum, category) => sum + category.items.length,
      0,
    ) ?? 0
  );
};

test("catalog carries exam presets", () => {
  assert.equal(countSectionItems("exams"), EXAM_PRESETS.length);
});

test("exam topics mirror the catalog-backed presets", () => {
  const examTopics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.exam,
  );

  assert.equal(examTopics.length, EXAM_PRESETS.length);
  assert.ok(examTopics.every((topic) => topic.category === "Presets"));
  assert.ok(
    examTopics.every((topic) => topic.modes[0]?.mode === LEARNING_MODE.exam),
  );
});
