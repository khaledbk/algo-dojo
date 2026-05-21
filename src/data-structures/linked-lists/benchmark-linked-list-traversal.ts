import { createLinkedList } from "@/data-structures/linked-lists/create-linked-list";
import { traverseLinkedList } from "@/data-structures/linked-lists/traverse-linked-list";

export const benchmarkLinkedListTraversal = (size: number): void => {
  const head = createLinkedList(size);
  traverseLinkedList(head);
};
