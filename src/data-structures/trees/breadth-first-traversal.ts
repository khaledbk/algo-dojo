import type { BinaryTreeNode } from "@/data-structures/trees/tree";

export const breadthFirstTraversal = (
  root: BinaryTreeNode | null,
): number[] => {
  if (root === null) {
    return [];
  }

  const queue: BinaryTreeNode[] = [root];
  const values: number[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) {
      continue;
    }
    values.push(current.value);
    if (current.left !== null) {
      queue.push(current.left);
    }
    if (current.right !== null) {
      queue.push(current.right);
    }
  }

  return values;
};
