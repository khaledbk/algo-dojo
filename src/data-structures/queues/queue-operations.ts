import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkQueueOperations } from "@/data-structures/queues/benchmark-queue-operations";
import { createQueueExample } from "@/data-structures/queues/create-queue-example";

export default benchmarkQueueOperations;

export const prepareQueueOperations = (size: number): DataStructureExample => {
  const example = createQueueExample(size);

  return {
    inputSummary: `enqueue values 1..${size}, then dequeue ${example.dequeuedValues.length} values`,
    outputSummary: `dequeued ${previewArray(example.dequeuedValues)} | front=${String(example.frontValue)} | queue=${previewArray(example.remainingValues)}`,
  };
};
