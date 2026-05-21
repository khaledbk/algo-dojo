import { formatLabelValue, theme } from "@/utils/terminalTheme";
import type { CombinationAlgorithmDefinition } from "@/app/types/algorithms";
import { benchmarkCombination } from "@/app/services/benchmarks/algorithmBenchmarks";
import { writeTranscriptLine } from "@/app/presenters/algorithms/transcript";
import { createSingleBenchmarkDemo } from "@/app/flows/algorithms/singleBenchmark";

export const createCombinationDemo = (
  algorithm: CombinationAlgorithmDefinition,
) => {
  return createSingleBenchmarkDemo(algorithm, {
    buildSizePrompt: ({ algorithm: selectedAlgorithm }) => {
      return `${selectedAlgorithm.label}: choose the maximum input size for the benchmark. Press Enter for ${selectedAlgorithm.defaultMaxInputSize}, or type b to go back.`;
    },
    prepare: ({ algorithm: selectedAlgorithm, maxInputSize }) => {
      const input = selectedAlgorithm.createInput(maxInputSize);
      const result = input.execute();
      const benchmarkPoints = benchmarkCombination(
        selectedAlgorithm,
        maxInputSize,
      );

      return {
        benchmarkPoints,
        transcriptIntro: [
          `Running ${selectedAlgorithm.label} up to input size ${maxInputSize}.`,
          `Expected growth: ${selectedAlgorithm.complexity.graphOrder}.`,
        ],
        renderTranscriptDetails: async (transcriptSpeed) => {
          await writeTranscriptLine(
            `\n${formatLabelValue("Generated input:", input.inputSummary)}`,
            transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue(
              "Result count:",
              `${result.length} ${selectedAlgorithm.resultLabel}`,
              theme.success,
            ),
            transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue(
              "Sample output:",
              selectedAlgorithm.previewOutput(result),
            ),
            transcriptSpeed,
          );
        },
      };
    },
  });
};
