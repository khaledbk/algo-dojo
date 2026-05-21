import assert from "node:assert/strict";
import test from "node:test";

import { readCatalog } from "@/app/catalog/catalogReader";
import { loadAllChallengeManifests } from "@/challenges/registry";
import { loadContentRepository } from "@/content/repository";

const countSectionItems = (sectionName: string): number => {
  const section = readCatalog().sections.find(
    (entry) => entry.section === sectionName,
  );

  return (
    section?.categories.reduce((total, category) => {
      return total + category.items.length;
    }, 0) ?? 0
  );
};

test("catalog carries quiz, assessment, and challenge metadata inventories", () => {
  const repository = loadContentRepository();
  const challengeManifests = loadAllChallengeManifests();

  assert.equal(countSectionItems("quiz"), repository.quizModules.length);
  assert.equal(
    countSectionItems("assessment"),
    repository.assessmentModules.length,
  );
  assert.equal(countSectionItems("challenges"), challengeManifests.length);
});
