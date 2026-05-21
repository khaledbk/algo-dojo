import { previewArray } from "@/app/services/benchmarks/algorithmBenchmarks";
import type { DataStructureExample } from "@/app/types/algorithms";
import { benchmarkStackOperations } from "@/data-structures/stacks/benchmark-stack-operations";
import { createStackExample } from "@/data-structures/stacks/create-stack-example";

export default benchmarkStackOperations;

export const prepareStackOperations = (size: number): DataStructureExample => {
  const example = createStackExample(size);

  return {
    inputSummary: `push values 1..${size}, then pop ${example.poppedValues.length} values`,
    outputSummary: `popped ${previewArray(example.poppedValues)} | top=${String(example.topValue)} | stack=${previewArray(example.remainingValues)}`,
  };
};
