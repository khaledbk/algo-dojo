import { createGraph } from "@/data-structures/graphs/create-graph";
import { depthFirstSearch } from "@/data-structures/graphs/depth-first-search";

export const benchmarkGraphDepthFirstTraversal = (size: number): void => {
  const graph = createGraph(size);
  depthFirstSearch(graph, 1);
};
