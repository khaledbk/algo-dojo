import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkGraphBreadthFirstTraversal } from "@/data-structures/graphs/benchmark-graph-breadth-first-traversal";
import { breadthFirstSearch } from "@/data-structures/graphs/breadth-first-search";
import { countGraphEdges } from "@/data-structures/graphs/count-graph-edges";
import { createGraph } from "@/data-structures/graphs/create-graph";

export default benchmarkGraphBreadthFirstTraversal;

export const prepareGraphBfs = (size: number): DataStructureExample => {
  const graph = createGraph(size);
  const values = breadthFirstSearch(graph, 1);

  return {
    inputSummary: `graph with ${size} nodes and ${countGraphEdges(graph)} edges`,
    outputSummary: `bfs order ${previewArray(values)}`,
  };
};
