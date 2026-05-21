import { formatLabelValue, theme } from "@/utils/terminalTheme";
import type {
  SearchAlgorithmDefinition,
  SearchTargetMode,
} from "@/app/types/algorithms";
import {
  benchmarkSearch,
  generateSortedUniqueArray,
  pickSearchTarget,
  previewArray,
} from "@/app/services/benchmarks/algorithmBenchmarks";
import { buildSearchTrace } from "@/app/services/traces/algorithmTraces";
import { writeTranscriptLine } from "@/app/presenters/algorithms/transcript";
import { showSearchWorkbench } from "@/app/presenters/algorithms/workbench";
import { BACK_TO_DEMO_MENU_LABEL } from "@/app/flows/algorithms/shared";
import { createSingleBenchmarkDemo } from "@/app/flows/algorithms/singleBenchmark";

export const createSearchDemo = (algorithm: SearchAlgorithmDefinition) => {
  return createSingleBenchmarkDemo(algorithm, {
    select: async (context) => {
      const targetMode = await context.promptForSelection(
        "Choose the search target mode:",
        [
          { key: "present", label: "Present value" },
          { key: "missing", label: "Missing value" },
        ],
        { backLabel: BACK_TO_DEMO_MENU_LABEL },
      );

      if (targetMode === "back") {
        return targetMode;
      }

      return targetMode.key as SearchTargetMode;
    },
    buildSizePrompt: ({ algorithm: selectedAlgorithm }) => {
      return `${selectedAlgorithm.label}: choose the maximum sorted array length for the benchmark. Press Enter for ${selectedAlgorithm.defaultMaxInputSize}, or type b to go back.`;
    },
    prepare: ({ algorithm: selectedAlgorithm, maxInputSize, selection }) => {
      const mode = selection ?? "present";
      const inputValues = generateSortedUniqueArray(maxInputSize);
      const target = pickSearchTarget(inputValues, mode);
      const index = selectedAlgorithm.run(inputValues, target);
      const benchmarkPoints = benchmarkSearch(
        selectedAlgorithm,
        maxInputSize,
        mode,
      );
      const visualInputValues = generateSortedUniqueArray(
        Math.min(maxInputSize, 18),
      );
      const visualTarget = pickSearchTarget(visualInputValues, mode);
      const searchTrace = buildSearchTrace(
        selectedAlgorithm.key,
        visualInputValues,
        visualTarget,
      );

      return {
        benchmarkPoints,
        transcriptIntro: [
          `Running ${selectedAlgorithm.label} with ${mode} targets up to size ${maxInputSize}.`,
          `Expected growth: ${selectedAlgorithm.complexity.graphOrder}.`,
        ],
        showWorkbench: async () => {
          await showSearchWorkbench({
            title: selectedAlgorithm.label,
            graphOrder: selectedAlgorithm.complexity.graphOrder,
            benchmarkPoints,
            trace: searchTrace,
            inputValues: visualInputValues,
            target: visualTarget,
          });
        },
        renderTranscriptDetails: async (transcriptSpeed) => {
          if (selectedAlgorithm.requiresSortedInput) {
            await writeTranscriptLine(
              theme.subdued(
                "This benchmark uses a sorted array because the algorithm depends on ordering.",
              ),
              transcriptSpeed,
            );
          }
          await writeTranscriptLine(
            `\n${formatLabelValue("Search input:", previewArray(inputValues))}`,
            transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue("Target value:", String(target)),
            transcriptSpeed,
          );
          await writeTranscriptLine(
            index >= 0
              ? formatLabelValue(
                  "Result:",
                  `found at index ${index}`,
                  theme.success,
                )
              : formatLabelValue("Result:", "value not found", theme.warning),
            transcriptSpeed,
          );
        },
      };
    },
  });
};
