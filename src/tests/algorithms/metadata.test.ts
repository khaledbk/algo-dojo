import assert from "node:assert/strict";
import test from "node:test";
import { readCatalog } from "@/app/catalog/catalogReader";
import { getComplexityName } from "@/app/constants/algorithms";
import { ALGORITHM_TECHNIQUE, COMPLEXITY_ORDER } from "@/app/types/algorithms";

const findCatalogItem = (sectionName: string, key: string) => {
  const catalog = readCatalog();
  const section = catalog.sections.find(
    (entry) => entry.section === sectionName,
  );
  if (section === undefined) {
    return undefined;
  }

  for (const category of section.categories) {
    const item = category.items.find((candidate) => candidate.key === key);
    if (item !== undefined) {
      return item;
    }
  }

  return undefined;
};

test("getComplexityName maps linearithmic growth", () => {
  assert.equal(
    getComplexityName(COMPLEXITY_ORDER.linearithmic),
    "Linearithmic",
  );
});

test("measured catalog exposes stability and auxiliary space metadata", () => {
  const bubbleSort = findCatalogItem("measured", "bubble-sort")?.meta as {
    meta: {
      technique: string;
      isStable: boolean;
      isInPlace: boolean;
      complexity: { auxiliarySpace: string };
    };
  };
  const mergeSort = findCatalogItem("measured", "merge-sort")?.meta as {
    meta: {
      technique: string;
      isStable: boolean;
      isInPlace: boolean;
      complexity: { auxiliarySpace: string };
    };
  };

  assert.deepEqual(
    {
      technique: bubbleSort?.meta.technique,
      isStable: bubbleSort?.meta.isStable,
      isInPlace: bubbleSort?.meta.isInPlace,
      auxiliarySpace: bubbleSort?.meta.complexity.auxiliarySpace,
    },
    {
      technique: ALGORITHM_TECHNIQUE.incremental,
      isStable: true,
      isInPlace: true,
      auxiliarySpace: COMPLEXITY_ORDER.constant,
    },
  );
  assert.deepEqual(
    {
      technique: mergeSort?.meta.technique,
      isStable: mergeSort?.meta.isStable,
      isInPlace: mergeSort?.meta.isInPlace,
      auxiliarySpace: mergeSort?.meta.complexity.auxiliarySpace,
    },
    {
      technique: ALGORITHM_TECHNIQUE.divideAndConquer,
      isStable: true,
      isInPlace: false,
      auxiliarySpace: COMPLEXITY_ORDER.linear,
    },
  );
});

test("search, combination, and data-structure catalogs expose technique metadata", () => {
  const linearSearch = findCatalogItem("measured", "linear-search")?.meta as {
    meta: { technique: string };
  };
  const subsets = findCatalogItem("measured", "subsets")?.meta as {
    meta: { technique: string };
  };
  const stackOperations = findCatalogItem("data-structures", "stack-operations")
    ?.meta as {
    meta: { technique: string };
  };

  assert.equal(linearSearch?.meta.technique, ALGORITHM_TECHNIQUE.bruteForce);
  assert.equal(subsets?.meta.technique, ALGORITHM_TECHNIQUE.backtracking);
  assert.equal(
    stackOperations?.meta.technique,
    ALGORITHM_TECHNIQUE.dataStructureOperations,
  );
});
