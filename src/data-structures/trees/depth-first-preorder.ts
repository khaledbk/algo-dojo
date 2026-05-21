import type { BinaryTreeNode } from "@/data-structures/trees/tree";

export const depthFirstPreorder = (root: BinaryTreeNode | null): number[] => {
  const values: number[] = [];
  visitPreorder(root, values);
  return values;
};

const visitPreorder = (node: BinaryTreeNode | null, values: number[]): void => {
  if (node === null) {
    return;
  }
  values.push(node.value);
  visitPreorder(node.left, values);
  visitPreorder(node.right, values);
};
