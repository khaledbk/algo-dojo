import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";
import { breadthFirstTraversal } from "@/data-structures/trees/breadth-first-traversal";

export const benchmarkTreeBreadthFirstTraversal = (size: number): void => {
  const root = createBalancedBinaryTree(size);
  breadthFirstTraversal(root);
};
