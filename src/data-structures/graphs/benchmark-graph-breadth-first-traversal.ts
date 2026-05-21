import { createGraph } from "@/data-structures/graphs/create-graph";
import { breadthFirstSearch } from "@/data-structures/graphs/breadth-first-search";

export const benchmarkGraphBreadthFirstTraversal = (size: number): void => {
  const graph = createGraph(size);
  breadthFirstSearch(graph, 1);
};
