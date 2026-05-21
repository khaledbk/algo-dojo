import type { DataStructureExample } from "@/app/types/algorithms";

class TreeNode {
  value: number;
  left: TreeNode | null = null;
  right: TreeNode | null = null;
  constructor(value: number) {
    this.value = value;
  }
}

let keysToInsert: number[] = [];
// eslint-disable-next-line @typescript-eslint/no-unused-vars
let rootForBenchmark: TreeNode | null = null;

export function prepareBstPart1(size: number): DataStructureExample {
  keysToInsert = Array.from({ length: size }, (_, i) => i);
  // shuffle to avoid worst-case O(N^2) line-tree insertions
  for (let i = keysToInsert.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [keysToInsert[i], keysToInsert[j]] = [keysToInsert[j], keysToInsert[i]];
  }

  return {
    inputSummary: `Inserting ${size} elements`,
    outputSummary: `Valid BST constructed`,
  };
}

export default function benchmarkBstPart1(size: number): void {
  let root: TreeNode | null = null;

  function insert(node: TreeNode | null, val: number): TreeNode {
    if (!node) return new TreeNode(val);
    if (val < node.value) {
      node.left = insert(node.left, val);
    } else if (val > node.value) {
      node.right = insert(node.right, val);
    }
    return node;
  }

  for (let i = 0; i < size; i++) {
    root = insert(root, keysToInsert[i]);
  }

  rootForBenchmark = root;
}
