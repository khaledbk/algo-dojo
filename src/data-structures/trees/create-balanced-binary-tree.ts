import type { BinaryTreeNode } from "@/data-structures/trees/tree";

export const createBalancedBinaryTree = (
  size: number,
): BinaryTreeNode | null => {
  const values = Array.from({ length: size }, (_, index) => index + 1);
  return buildTree(values, 0, values.length - 1);
};

const buildTree = (
  values: number[],
  leftIndex: number,
  rightIndex: number,
): BinaryTreeNode | null => {
  if (leftIndex > rightIndex) {
    return null;
  }
  const middleIndex = Math.floor((leftIndex + rightIndex) / 2);
  return {
    value: values[middleIndex],
    left: buildTree(values, leftIndex, middleIndex - 1),
    right: buildTree(values, middleIndex + 1, rightIndex),
  };
};
