import { formatLabelValue, theme } from "@/utils/terminalTheme";
import type { Demo, DemoContext, DemoRunResult } from "@/app/types/demo";
import type {
  SearchAlgorithmDefinition,
  SearchTargetMode,
  SortAlgorithmDefinition,
} from "@/app/types/algorithms";
import { getAppDashboard } from "@/app/appDashboard";
import {
  benchmarkSearchComparison,
  benchmarkSortComparison,
  generateRandomArray,
  generateSortedUniqueArray,
  pickSearchTarget,
  previewArray,
} from "@/app/services/benchmarks/algorithmBenchmarks";
import {
  renderComparisonReport,
  writeTranscriptLine,
} from "@/app/presenters/algorithms/transcript";
import {
  BACK_TO_DEMO_MENU_LABEL,
  beginDashboardTranscript,
  buildComparisonChartPreview,
  buildComparisonDemoDetails,
  holdDashboardResults,
  promptForInteger,
} from "@/app/flows/algorithms/shared";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";

export const createSortComparisonDemo = (
  title: string,
  algorithms: SortAlgorithmDefinition[],
  defaultMaxLength: number,
): Demo => {
  return {
    key: "compare-all-sorts",
    label: title,
    details: buildComparisonDemoDetails({
      categoryLabel: "sort",
      algorithmCount: algorithms.length,
      defaultMaxLength,
      extraNote:
        "All algorithms run against the same random input sizes so the chart emphasizes curve shape differences.",
    }),
    chartPreview: buildComparisonChartPreview({
      title,
      defaultMaxLength,
      algorithms,
    }),
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      return getAppWorkflowCoordinator().runLearningWorkflow(
        "benchmark",
        title,
        async (workflow) => {
          getAppDashboard()?.beginAlgorithmSession(
            title,
            buildComparisonChartPreview({
              title,
              defaultMaxLength,
              algorithms,
            }),
          );
          workflow.send({ type: "SCENARIO_SELECTED" });
          const minInputSize = Math.max(
            ...algorithms.map((algorithm) => algorithm.minInputSize),
          );
          const maxInputSize = Math.min(
            ...algorithms.map((algorithm) => algorithm.maxInputSize),
          );
          const maxLength = await promptForInteger(
            context,
            `${title}: choose the maximum array length for the comparison benchmark. Press Enter for ${defaultMaxLength}, or type b to go back.`,
            minInputSize,
            maxInputSize,
            defaultMaxLength,
          );

          if (maxLength === "back") {
            workflow.send({ type: "BACK" });
            return "back";
          }

          workflow.send({ type: "INPUT_CONFIRMED" });
          const sampleInput = generateRandomArray(maxLength);
          const comparison = benchmarkSortComparison(algorithms, maxLength);

          beginDashboardTranscript(title, [
            `Comparing ${algorithms.length} sort algorithms up to size ${maxLength}.`,
          ]);

          await writeTranscriptLine(
            theme.description(
              "Compare mode benchmarks every selected sort on the same input sizes.",
            ),
            context.transcriptSpeed,
          );
          await writeTranscriptLine(
            `\n${formatLabelValue("Shared random input sample:", previewArray(sampleInput))}`,
            context.transcriptSpeed,
          );
          await renderComparisonReport(
            title,
            comparison,
            context.transcriptSpeed,
          );
          workflow.send({ type: "BENCHMARK_COMPLETED" });
          await holdDashboardResults(title);
          workflow.send({ type: "CONTINUE" });
        },
      );
    },
  };
};

export const createSearchComparisonDemo = (
  title: string,
  algorithms: SearchAlgorithmDefinition[],
  defaultMaxLength: number,
): Demo => {
  return {
    key: "compare-all-searches",
    label: title,
    details: buildComparisonDemoDetails({
      categoryLabel: "search",
      algorithmCount: algorithms.length,
      defaultMaxLength,
      extraNote:
        "Choose present or missing targets first, then compare the resulting curves on the same sorted inputs.",
    }),
    chartPreview: buildComparisonChartPreview({
      title,
      defaultMaxLength,
      algorithms,
    }),
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      return getAppWorkflowCoordinator().runLearningWorkflow(
        "benchmark",
        title,
        async (workflow) => {
          getAppDashboard()?.beginAlgorithmSession(
            title,
            buildComparisonChartPreview({
              title,
              defaultMaxLength,
              algorithms,
            }),
          );
          const targetMode = await context.promptForSelection(
            "Choose the search target mode for the comparison:",
            [
              { key: "present", label: "Present value" },
              { key: "missing", label: "Missing value" },
            ],
            { backLabel: BACK_TO_DEMO_MENU_LABEL },
          );

          if (targetMode === "back") {
            workflow.send({ type: "BACK" });
            return "back";
          }

          workflow.send({ type: "SCENARIO_SELECTED" });
          const minInputSize = Math.max(
            ...algorithms.map((algorithm) => algorithm.minInputSize),
          );
          const maxInputSize = Math.min(
            ...algorithms.map((algorithm) => algorithm.maxInputSize),
          );
          const maxLength = await promptForInteger(
            context,
            `${title}: choose the maximum sorted array length for the comparison benchmark. Press Enter for ${defaultMaxLength}, or type b to go back.`,
            minInputSize,
            maxInputSize,
            defaultMaxLength,
          );

          if (maxLength === "back") {
            workflow.send({ type: "BACK" });
            return "back";
          }

          workflow.send({ type: "INPUT_CONFIRMED" });
          const mode = targetMode.key as SearchTargetMode;
          const sampleInput = generateSortedUniqueArray(maxLength);
          const target = pickSearchTarget(sampleInput, mode);
          const comparison = benchmarkSearchComparison(
            algorithms,
            maxLength,
            mode,
          );

          beginDashboardTranscript(title, [
            `Comparing ${algorithms.length} search algorithms with ${mode} targets up to size ${maxLength}.`,
          ]);

          await writeTranscriptLine(
            theme.description(
              "Compare mode benchmarks every selected search on the same sorted input sizes.",
            ),
            context.transcriptSpeed,
          );
          await writeTranscriptLine(
            `\n${formatLabelValue("Shared sorted input sample:", previewArray(sampleInput))}`,
            context.transcriptSpeed,
          );
          await writeTranscriptLine(
            formatLabelValue(
              "Target value used for the sample run:",
              String(target),
            ),
            context.transcriptSpeed,
          );
          await renderComparisonReport(
            title,
            comparison,
            context.transcriptSpeed,
          );
          workflow.send({ type: "BENCHMARK_COMPLETED" });
          await holdDashboardResults(title);
          workflow.send({ type: "CONTINUE" });
        },
      );
    },
  };
};
