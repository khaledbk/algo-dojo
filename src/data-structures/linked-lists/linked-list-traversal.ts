import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkLinkedListTraversal } from "@/data-structures/linked-lists/benchmark-linked-list-traversal";
import { createLinkedList } from "@/data-structures/linked-lists/create-linked-list";
import { traverseLinkedList } from "@/data-structures/linked-lists/traverse-linked-list";

export default benchmarkLinkedListTraversal;

export const prepareLinkedListTraversal = (
  size: number,
): DataStructureExample => {
  const values = traverseLinkedList(createLinkedList(size));

  return {
    inputSummary: `singly linked list with node values 1..${size}`,
    outputSummary: `visited ${previewArray(values)} | tail=${values[values.length - 1]}`,
  };
};
