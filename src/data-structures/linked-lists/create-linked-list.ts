import type { LinkedListNode } from "@/data-structures/linked-lists/list";

export const createLinkedList = (size: number): LinkedListNode | null => {
  let head: LinkedListNode | null = null;
  let tail: LinkedListNode | null = null;

  for (let value = 1; value <= size; value += 1) {
    const node: LinkedListNode = { value, next: null };
    if (head === null) {
      head = node;
      tail = node;
      continue;
    }
    if (tail !== null) {
      tail.next = node;
    }
    tail = node;
  }

  return head;
};
