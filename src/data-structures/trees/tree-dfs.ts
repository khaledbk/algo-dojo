import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkTreeDepthFirstTraversal } from "@/data-structures/trees/benchmark-tree-depth-first-traversal";
import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";
import { depthFirstPreorder } from "@/data-structures/trees/depth-first-preorder";

export default benchmarkTreeDepthFirstTraversal;

export const prepareTreeDfs = (size: number): DataStructureExample => {
  const values = depthFirstPreorder(createBalancedBinaryTree(size));

  return {
    inputSummary: `balanced binary tree built from values 1..${size}`,
    outputSummary: `preorder ${previewArray(values)}`,
  };
};
