import assert from "node:assert/strict";
import test from "node:test";
import { binarySearch } from "@/algorithms/search/binary";
import { exponentialSearch } from "@/algorithms/search/exponential";
import { jumpSearch } from "@/algorithms/search/jump";
import { linearSearch } from "@/algorithms/search/linear";

const SEARCH_INPUT = [1, 3, 5, 7, 9, 11, 13];

const SEARCH_IMPLEMENTATIONS = [
  ["linearSearch", linearSearch],
  ["binarySearch", binarySearch],
  ["jumpSearch", jumpSearch],
  ["exponentialSearch", exponentialSearch],
] as const;

for (const [label, searchImplementation] of SEARCH_IMPLEMENTATIONS) {
  test(`${label} finds a present value`, () => {
    assert.equal(searchImplementation(SEARCH_INPUT, 7), 3);
    assert.equal(searchImplementation(SEARCH_INPUT, 1), 0);
    assert.equal(searchImplementation(SEARCH_INPUT, 13), 6);
  });

  test(`${label} returns -1 for a missing value`, () => {
    assert.equal(searchImplementation(SEARCH_INPUT, 4), -1);
    assert.equal(searchImplementation([], 4), -1);
  });
}
