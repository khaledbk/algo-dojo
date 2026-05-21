import type { DataStructureExample } from "@/app/types/algorithms";

let edges: [number, number][] = [];
// eslint-disable-next-line @typescript-eslint/no-unused-vars
let graphForBenchmark: Map<number, number[]> | null = null;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
let nodeCount = 0;

export function prepareGraphBasics(size: number): DataStructureExample {
  nodeCount = size;
  edges = [];
  // Build a sparse random graph with ~2 edges per node
  for (let i = 0; i < size; i++) {
    const target1 = Math.floor(Math.random() * size);
    const target2 = Math.floor(Math.random() * size);
    if (target1 !== i) edges.push([i, target1]);
    if (target2 !== i) edges.push([i, target2]);
  }

  return {
    inputSummary: `Building an adjacency list for ${size} nodes with ${edges.length} edges`,
    outputSummary: "Graph successfully built in memory",
  };
}

export default function benchmarkGraphBasics(size: number): void {
  const graph = new Map<number, number[]>();

  for (let i = 0; i < size; i++) {
    graph.set(i, []);
  }

  for (const [u, v] of edges) {
    const neighbors = graph.get(u);
    if (neighbors) {
      neighbors.push(v);
    }
  }

  graphForBenchmark = graph;
}
