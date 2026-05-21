import type { Graph } from "@/data-structures/graphs/graph";

export const breadthFirstSearch = (
  graph: Graph,
  startNode: number,
): number[] => {
  const queue: number[] = [startNode];
  const visited = new Set<number>([startNode]);
  const order: number[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) {
      continue;
    }
    order.push(current);
    for (const neighbor of graph.get(current) ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return order;
};
