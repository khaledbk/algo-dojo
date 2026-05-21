import { formatLabelValue } from "@/utils/terminalTheme";
import type { SortAlgorithmDefinition } from "@/app/types/algorithms";
import {
  benchmarkSort,
  generateRandomArray,
  previewArray,
} from "@/app/services/benchmarks/algorithmBenchmarks";
import { buildSortTrace } from "@/app/services/traces/algorithmTraces";
import { writeTranscriptLine } from "@/app/presenters/algorithms/transcript";
import { showSortWorkbench } from "@/app/presenters/algorithms/workbench";
import { createSingleBenchmarkDemo } from "@/app/flows/algorithms/singleBenchmark";

export const createSortDemo = (algorithm: SortAlgorithmDefinition) => {
  return createSingleBenchmarkDemo(algorithm, {
    buildSizePrompt: ({ algorithm: selectedAlgorithm }) => {
      return `${selectedAlgorithm.label}: choose the maximum array length for the benchmark. Press Enter for ${selectedAlgorithm.defaultMaxInputSize}, or type b to go back.`;
    },
    prepare: ({ algorithm: selectedAlgorithm, maxInputSize }) => {
      const benchmarkPoints = benchmarkSort(selectedAlgorithm, maxInputSize);
      const inputValues = generateRandomArray(maxInputSize);
      const outputValues = selectedAlgorithm.run([...inputValues]);
      const visualSample = generateRandomArray(Math.min(maxInputSize, 14));
      const sortTrace = buildSortTrace(selectedAlgorithm.key, visualSample);

      return {
        benchmarkPoints,
        transcriptIntro: [
          `Running ${selectedAlgorithm.label} with a maximum input length of ${maxInputSize}.`,
          `Expected growth: ${selectedAlgorithm.complexity.graphOrder}.`,
        ],
        showWorkbench: async () => {
          await showSortWorkbench({
            title: selectedAlgorithm.label,
            graphOrder: selectedAlgorithm.complexity.graphOrder,
            benchmarkPoints,
            trace: sortTrace,
          });
        },
        renderTranscriptDetails: async (transcriptSpeed) => {
          await writeTranscriptLine(
            `\n${formatLabelValue("Random input:", previewArray(inputValues))}`,
            transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue("Sorted output:", previewArray(outputValues)),
            transcriptSpeed,
          );
        },
      };
    },
  });
};
