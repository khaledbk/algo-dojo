import type { Graph } from "@/data-structures/graphs/graph";

export const createGraph = (size: number): Graph => {
  const graph: Graph = new Map<number, number[]>();

  for (let node = 1; node <= size; node += 1) {
    graph.set(node, []);
  }

  for (let node = 1; node <= size; node += 1) {
    if (node < size) {
      connect(graph, node, node + 1);
    }
    if (node + 2 <= size) {
      connect(graph, node, node + 2);
    }
  }

  return graph;
};

const connect = (graph: Graph, leftNode: number, rightNode: number): void => {
  const leftNeighbors = graph.get(leftNode);
  const rightNeighbors = graph.get(rightNode);
  if (leftNeighbors === undefined || rightNeighbors === undefined) {
    return;
  }
  if (!leftNeighbors.includes(rightNode)) {
    leftNeighbors.push(rightNode);
  }
  if (!rightNeighbors.includes(leftNode)) {
    rightNeighbors.push(leftNode);
  }
};
