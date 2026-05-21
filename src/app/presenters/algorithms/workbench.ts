import Table from "cli-table3";
import { getAppDashboard } from "@/app/appDashboard";
import { breadthFirstSearch as graphBreadthFirstSearch } from "@/data-structures/graphs/breadth-first-search";
import { createGraph } from "@/data-structures/graphs/create-graph";
import { depthFirstSearch as graphDepthFirstSearch } from "@/data-structures/graphs/depth-first-search";
import { createLinkedList } from "@/data-structures/linked-lists/create-linked-list";
import { traverseLinkedList } from "@/data-structures/linked-lists/traverse-linked-list";
import { createQueueExample } from "@/data-structures/queues/create-queue-example";
import { createStackExample } from "@/data-structures/stacks/create-stack-example";
import { breadthFirstTraversal } from "@/data-structures/trees/breadth-first-traversal";
import { createBalancedBinaryTree } from "@/data-structures/trees/create-balanced-binary-tree";
import { depthFirstPreorder } from "@/data-structures/trees/depth-first-preorder";
import { supportsRawTerminal, wait } from "@/app/shell/runtime";
import type { BenchmarkPoint, ComplexityOrder } from "@/app/types/algorithms";
import type {
  SearchTrace,
  SortTrace,
} from "@/app/services/traces/algorithmTraces";
import { formatLabelValue, theme } from "@/utils/terminalTheme";

type SortWorkbenchOptions = {
  title: string;
  graphOrder: ComplexityOrder;
  benchmarkPoints: BenchmarkPoint[];
  trace: SortTrace;
};

type SearchWorkbenchOptions = {
  title: string;
  graphOrder: ComplexityOrder;
  benchmarkPoints: BenchmarkPoint[];
  trace: SearchTrace;
  inputValues: number[];
  target: number;
};

type DataStructureWorkbenchOptions = {
  title: string;
  graphOrder: ComplexityOrder;
  benchmarkPoints: BenchmarkPoint[];
  algorithmKey: string;
  size: number;
};

type DataStructurePanel = {
  barTitles: string[];
  barData: number[];
  logLines: string[];
  summaryRows: string[][];
  gaugePercent: number;
  gaugeStack?: Array<{ percent: number; stroke: string }>;
};

const isInlineDashboardActive = (): boolean => {
  return getAppDashboard()?.available === true;
};

const formatMilliseconds = (value: number): string => {
  return `${value.toFixed(value >= 10 ? 1 : 2)} ms`;
};

const buildBenchmarkTable = (
  benchmarkPoints: BenchmarkPoint[],
  graphOrder: ComplexityOrder,
): string => {
  const table = new Table({
    head: ["size", "avg ms", "expected order"],
    colAligns: ["right", "right", "left"],
    style: { head: [], border: [] },
  });

  for (const point of benchmarkPoints) {
    table.push([
      String(point.size),
      formatMilliseconds(point.elapsedMs),
      graphOrder,
    ]);
  }

  return table.toString();
};

const printWorkbenchHeader = (
  title: string,
  graphOrder: ComplexityOrder,
  benchmarkPoints: BenchmarkPoint[],
): void => {
  const latestPoint = benchmarkPoints[benchmarkPoints.length - 1];
  const heading = theme.section(`-- ${title} workbench --`);
  console.log(`\n${heading}`);
  console.log(formatLabelValue("Expected growth:", graphOrder));
  if (latestPoint !== undefined) {
    console.log(
      formatLabelValue(
        "Max sample size:",
        String(latestPoint.size),
        theme.value,
      ),
    );
  }
  console.log(buildBenchmarkTable(benchmarkPoints, graphOrder));
};

const printTimedLines = async (
  lines: string[],
  delayMs: number,
): Promise<void> => {
  for (const line of lines) {
    console.log(line);
    if (supportsRawTerminal()) {
      await wait(delayMs);
    }
  }
};

const sampleFrames = (frames: number[][], events: string[]): string[] => {
  return frames.map((frame, index) => {
    const event = events[index] ?? `Frame ${index + 1}`;
    return `${theme.label(event)} ${theme.value(frame.join(", "))}`;
  });
};

const sampleSearchEvents = (trace: SearchTrace): string[] => {
  return trace.events.map((event, index) => {
    const probe = trace.probes[index];
    const window = trace.windows[index];
    const probeLabel =
      probe === undefined ? "" : ` probe ${String(probe).padStart(2, " ")}`;
    const windowLabel =
      window === undefined ? "" : ` window ${String(window).padStart(2, " ")}`;
    return `${theme.label(event)}${theme.subdued(probeLabel)}${theme.subdued(windowLabel)}`;
  });
};

export const showSortWorkbench = async (
  options: SortWorkbenchOptions,
): Promise<void> => {
  if (isInlineDashboardActive()) {
    return;
  }

  printWorkbenchHeader(
    options.title,
    options.graphOrder,
    options.benchmarkPoints,
  );
  console.log(
    formatLabelValue("Input sample:", options.trace.input.join(", ")),
  );
  console.log(
    formatLabelValue("Output sample:", options.trace.output.join(", ")),
  );
  await printTimedLines(
    sampleFrames(options.trace.frames, options.trace.events),
    80,
  );
};

export const showSearchWorkbench = async (
  options: SearchWorkbenchOptions,
): Promise<void> => {
  if (isInlineDashboardActive()) {
    return;
  }

  printWorkbenchHeader(
    options.title,
    options.graphOrder,
    options.benchmarkPoints,
  );
  console.log(formatLabelValue("Target:", String(options.target)));
  console.log(
    formatLabelValue("Input size:", String(options.inputValues.length)),
  );
  console.log(
    formatLabelValue("Found index:", String(options.trace.foundIndex)),
  );
  await printTimedLines(sampleSearchEvents(options.trace), 80);
};

export const showDataStructureWorkbench = async (
  options: DataStructureWorkbenchOptions,
): Promise<void> => {
  if (isInlineDashboardActive()) {
    return;
  }

  const panel = buildDataStructurePanel(options.algorithmKey, options.size);
  printWorkbenchHeader(
    options.title,
    options.graphOrder,
    options.benchmarkPoints,
  );
  console.log(
    formatLabelValue(
      "Behavior snapshot:",
      panel.barTitles
        .map((title, index) => `${title}=${panel.barData[index] ?? 0}`)
        .join(" | "),
    ),
  );
  console.log(formatLabelValue("Progress:", `${panel.gaugePercent}%`));

  const summaryTable = new Table({
    head: ["field", "value"],
    colWidths: [20, 52],
    style: { head: [], border: [] },
  });
  for (const row of panel.summaryRows) {
    summaryTable.push(row);
  }
  console.log(summaryTable.toString());
  await printTimedLines(panel.logLines, 90);
};

const buildDataStructurePanel = (
  algorithmKey: string,
  size: number,
): DataStructurePanel => {
  switch (algorithmKey) {
    case "stack-operations": {
      const example = createStackExample(size);
      return {
        barTitles: ["pushed", "popped", "left"],
        barData: [
          size,
          example.poppedValues.length,
          example.remainingValues.length,
        ],
        logLines: [
          `Pushed ${size} values onto the stack.`,
          `Popped ${example.poppedValues.length} values back off.`,
          `Top of stack is now ${String(example.topValue)}.`,
        ],
        summaryRows: [
          ["Operations", `${size + example.poppedValues.length}`],
          ["Popped sample", example.poppedValues.slice(0, 8).join(", ")],
          ["Top value", String(example.topValue)],
        ],
        gaugePercent: 100,
      };
    }
    case "queue-operations": {
      const example = createQueueExample(size);
      return {
        barTitles: ["enqueued", "dequeued", "left"],
        barData: [
          size,
          example.dequeuedValues.length,
          example.remainingValues.length,
        ],
        logLines: [
          `Enqueued ${size} values.`,
          `Dequeued ${example.dequeuedValues.length} values.`,
          `Front of queue is now ${String(example.frontValue)}.`,
        ],
        summaryRows: [
          ["Operations", `${size + example.dequeuedValues.length}`],
          ["Dequeued sample", example.dequeuedValues.slice(0, 8).join(", ")],
          ["Front value", String(example.frontValue)],
        ],
        gaugePercent: 100,
      };
    }
    case "linked-list-traversal": {
      const values = traverseLinkedList(createLinkedList(size));
      return {
        barTitles: ["visited", "tail"],
        barData: [values.length, values[values.length - 1] ?? 0],
        logLines: [
          `Visited ${values.length} linked-list nodes from head to tail.`,
          `Traversal ends at value ${String(values[values.length - 1])}.`,
        ],
        summaryRows: [
          ["Visited nodes", String(values.length)],
          ["Sample", values.slice(0, 8).join(", ")],
          ["Tail", String(values[values.length - 1])],
        ],
        gaugePercent: 100,
      };
    }
    case "tree-bfs": {
      const values = breadthFirstTraversal(createBalancedBinaryTree(size));
      return {
        barTitles: ["nodes", "levels"],
        barData: [values.length, Math.max(1, Math.ceil(Math.log2(size + 1)))],
        logLines: [
          `Visited ${values.length} tree nodes level by level.`,
          `Queue-based traversal expands one level at a time.`,
        ],
        summaryRows: [
          ["Visited nodes", String(values.length)],
          ["Traversal sample", values.slice(0, 8).join(", ")],
          [
            "Approx levels",
            String(Math.max(1, Math.ceil(Math.log2(size + 1)))),
          ],
        ],
        gaugePercent: 100,
      };
    }
    case "tree-dfs": {
      const values = depthFirstPreorder(createBalancedBinaryTree(size));
      return {
        barTitles: ["nodes", "depth"],
        barData: [values.length, Math.max(1, Math.ceil(Math.log2(size + 1)))],
        logLines: [
          `Visited ${values.length} tree nodes in preorder.`,
          `Depth-first traversal follows a branch before backtracking.`,
        ],
        summaryRows: [
          ["Visited nodes", String(values.length)],
          ["Traversal sample", values.slice(0, 8).join(", ")],
          ["Approx depth", String(Math.max(1, Math.ceil(Math.log2(size + 1))))],
        ],
        gaugePercent: 100,
      };
    }
    case "graph-bfs": {
      const graph = createGraph(size);
      const values = graphBreadthFirstSearch(graph, 1);
      return {
        barTitles: ["visited", "frontier"],
        barData: [values.length, Math.max(1, Math.ceil(Math.sqrt(size)))],
        logLines: [
          `Visited ${values.length} graph nodes with BFS from node 1.`,
          `Breadth-first traversal fans out by frontier layers.`,
        ],
        summaryRows: [
          ["Visited nodes", String(values.length)],
          ["Traversal sample", values.slice(0, 8).join(", ")],
          ["Frontier width", String(Math.max(1, Math.ceil(Math.sqrt(size))))],
        ],
        gaugePercent: 100,
      };
    }
    case "graph-dfs": {
      const graph = createGraph(size);
      const values = graphDepthFirstSearch(graph, 1);
      return {
        barTitles: ["visited", "stack"],
        barData: [values.length, Math.max(1, Math.ceil(Math.sqrt(size)))],
        logLines: [
          `Visited ${values.length} graph nodes with DFS from node 1.`,
          `Depth-first traversal keeps drilling through neighbors.`,
        ],
        summaryRows: [
          ["Visited nodes", String(values.length)],
          ["Traversal sample", values.slice(0, 8).join(", ")],
          [
            "Stack depth proxy",
            String(Math.max(1, Math.ceil(Math.sqrt(size)))),
          ],
        ],
        gaugePercent: 100,
      };
    }
    default:
      return {
        barTitles: ["size"],
        barData: [size],
        logLines: ["No specialized workload panel available."],
        summaryRows: [["Input size", String(size)]],
        gaugePercent: 100,
      };
  }
};
