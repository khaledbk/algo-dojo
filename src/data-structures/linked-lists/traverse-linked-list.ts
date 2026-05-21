import type { LinkedListNode } from "@/data-structures/linked-lists/list";

export const traverseLinkedList = (head: LinkedListNode | null): number[] => {
  const values: number[] = [];
  let current = head;
  while (current !== null) {
    values.push(current.value);
    current = current.next;
  }
  return values;
};
