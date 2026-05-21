import { formatLabelValue } from "@/utils/terminalTheme";
import type { DataStructureAlgorithmDefinition } from "@/app/types/algorithms";
import { benchmarkDataStructure } from "@/app/services/benchmarks/algorithmBenchmarks";
import { writeTranscriptLine } from "@/app/presenters/algorithms/transcript";
import { showDataStructureWorkbench } from "@/app/presenters/algorithms/workbench";
import { createSingleBenchmarkDemo } from "@/app/flows/algorithms/singleBenchmark";

export const createDataStructureDemo = (
  algorithm: DataStructureAlgorithmDefinition,
) => {
  return createSingleBenchmarkDemo(algorithm, {
    buildSizePrompt: ({ algorithm: selectedAlgorithm }) => {
      return `${selectedAlgorithm.label}: choose the maximum ${selectedAlgorithm.inputSizeLabel} for the benchmark. Press Enter for ${selectedAlgorithm.defaultMaxInputSize}, or type b to go back.`;
    },
    prepare: ({ algorithm: selectedAlgorithm, maxInputSize }) => {
      const example = selectedAlgorithm.createExample(maxInputSize);
      const benchmarkPoints = benchmarkDataStructure(
        selectedAlgorithm,
        maxInputSize,
      );

      return {
        benchmarkPoints,
        transcriptIntro: [
          `Running ${selectedAlgorithm.label} with a workload size of ${maxInputSize}.`,
          `Expected growth: ${selectedAlgorithm.complexity.graphOrder}.`,
        ],
        showWorkbench: async () => {
          await showDataStructureWorkbench({
            title: selectedAlgorithm.label,
            graphOrder: selectedAlgorithm.complexity.graphOrder,
            benchmarkPoints,
            algorithmKey: selectedAlgorithm.key,
            size: maxInputSize,
          });
        },
        renderTranscriptDetails: async (transcriptSpeed) => {
          await writeTranscriptLine(
            `\n${formatLabelValue("Generated input:", example.inputSummary)}`,
            transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue("Result:", example.outputSummary),
            transcriptSpeed,
          );
        },
      };
    },
  });
};
