import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkTreeBreadthFirstTraversal } from "@/data-structures/trees/benchmark-tree-breadth-first-traversal";
import { breadthFirstTraversal } from "@/data-structures/trees/breadth-first-traversal";
import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";

export default benchmarkTreeBreadthFirstTraversal;

export const prepareTreeBfs = (size: number): DataStructureExample => {
  const values = breadthFirstTraversal(createBalancedBinaryTree(size));

  return {
    inputSummary: `balanced binary tree built from values 1..${size}`,
    outputSummary: `level order ${previewArray(values)}`,
  };
};
