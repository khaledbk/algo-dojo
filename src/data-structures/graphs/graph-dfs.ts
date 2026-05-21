import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkGraphDepthFirstTraversal } from "@/data-structures/graphs/benchmark-graph-depth-first-traversal";
import { countGraphEdges } from "@/data-structures/graphs/count-graph-edges";
import { createGraph } from "@/data-structures/graphs/create-graph";
import { depthFirstSearch } from "@/data-structures/graphs/depth-first-search";

export default benchmarkGraphDepthFirstTraversal;

export const prepareGraphDfs = (size: number): DataStructureExample => {
  const graph = createGraph(size);
  const values = depthFirstSearch(graph, 1);

  return {
    inputSummary: `graph with ${size} nodes and ${countGraphEdges(graph)} edges`,
    outputSummary: `dfs order ${previewArray(values)}`,
  };
};
