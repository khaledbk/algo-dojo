import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";
import { depthFirstPreorder } from "@/data-structures/trees/depth-first-preorder";

export const benchmarkTreeDepthFirstTraversal = (size: number): void => {
  const root = createBalancedBinaryTree(size);
  depthFirstPreorder(root);
};
