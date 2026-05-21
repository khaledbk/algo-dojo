import type { Graph } from "@/data-structures/graphs/graph";

export const depthFirstSearch = (graph: Graph, startNode: number): number[] => {
  const stack: number[] = [startNode];
  const visited = new Set<number>();
  const order: number[] = [];

  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined || visited.has(current)) {
      continue;
    }
    visited.add(current);
    order.push(current);
    const neighbors = [...(graph.get(current) ?? [])].reverse();
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        stack.push(neighbor);
      }
    }
  }

  return order;
};
