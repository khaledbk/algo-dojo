import type { Graph } from "@/data-structures/graphs/graph";

export const countGraphEdges = (graph: Graph): number => {
  let total = 0;
  for (const neighbors of graph.values()) {
    total += neighbors.length;
  }
  return total / 2;
};
