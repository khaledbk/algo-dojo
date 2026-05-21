import assert from "node:assert/strict";
import test from "node:test";
import { breadthFirstSearch } from "@/data-structures/graphs/breadth-first-search";
import { countGraphEdges } from "@/data-structures/graphs/count-graph-edges";
import { createGraph } from "@/data-structures/graphs/create-graph";
import { depthFirstSearch } from "@/data-structures/graphs/depth-first-search";
import { createLinkedList } from "@/data-structures/linked-lists/create-linked-list";
import { traverseLinkedList } from "@/data-structures/linked-lists/traverse-linked-list";
import { Queue } from "@/data-structures/queues/queue";
import { Stack } from "@/data-structures/stacks/stack";
import { breadthFirstTraversal } from "@/data-structures/trees/breadth-first-traversal";
import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";
import { depthFirstPreorder } from "@/data-structures/trees/depth-first-preorder";

test("Stack preserves LIFO order", () => {
  const stack = new Stack<number>();

  stack.push(1);
  stack.push(2);
  stack.push(3);

  assert.equal(stack.peek(), 3);
  assert.equal(stack.pop(), 3);
  assert.equal(stack.pop(), 2);
  assert.deepEqual(stack.values(), [1]);
});

test("Queue preserves FIFO order", () => {
  const queue = new Queue<number>();

  queue.enqueue(1);
  queue.enqueue(2);
  queue.enqueue(3);

  assert.equal(queue.peek(), 1);
  assert.equal(queue.dequeue(), 1);
  assert.equal(queue.dequeue(), 2);
  assert.deepEqual(queue.values(), [3]);
});

test("Linked list traversal visits nodes in insertion order", () => {
  const head = createLinkedList(5);

  assert.deepEqual(traverseLinkedList(head), [1, 2, 3, 4, 5]);
  assert.deepEqual(traverseLinkedList(createLinkedList(0)), []);
});

test("Balanced tree traversals remain stable", () => {
  const root = createBalancedBinaryTree(7);

  assert.deepEqual(breadthFirstTraversal(root), [4, 2, 6, 1, 3, 5, 7]);
  assert.deepEqual(depthFirstPreorder(root), [4, 2, 1, 3, 6, 5, 7]);
});

test("Graph traversals cover all reachable nodes", () => {
  const graph = createGraph(5);

  assert.equal(countGraphEdges(graph), 7);
  assert.deepEqual(breadthFirstSearch(graph, 1), [1, 2, 3, 4, 5]);
  assert.deepEqual(depthFirstSearch(graph, 1), [1, 2, 3, 4, 5]);
});
