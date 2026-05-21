import assert from "node:assert/strict";
import test from "node:test";
import { bubbleSort } from "@/algorithms/sort/bubble";
import { heapSort } from "@/algorithms/sort/heap";
import { insertionSort } from "@/algorithms/sort/insertion";
import { mergeSort } from "@/algorithms/sort/merge";
import { quickSort } from "@/algorithms/sort/quick";
import { selectionSort } from "@/algorithms/sort/selection";

const SORT_CASES = [
  {
    input: [5, 3, 8, 3, 1, 0, -2],
    expected: [-2, 0, 1, 3, 3, 5, 8],
  },
  {
    input: [1],
    expected: [1],
  },
  {
    input: [],
    expected: [],
  },
];

const SORT_IMPLEMENTATIONS = [
  ["bubbleSort", bubbleSort],
  ["insertionSort", insertionSort],
  ["selectionSort", selectionSort],
  ["mergeSort", mergeSort],
  ["quickSort", quickSort],
  ["heapSort", heapSort],
] as const;

for (const [label, sortImplementation] of SORT_IMPLEMENTATIONS) {
  test(`${label} sorts the input array in place`, () => {
    for (const sortCase of SORT_CASES) {
      const source = [...sortCase.input];
      const result = sortImplementation(source);

      assert.deepEqual(result, sortCase.expected);
      // New textbook contract: the algorithm mutates and returns the input.
      assert.strictEqual(result, source);
      assert.deepEqual(source, sortCase.expected);
    }
  });
}
