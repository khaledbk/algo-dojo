import { getAppDashboard } from "@/app/appDashboard";
import {
  beginDashboardTranscript,
  buildBenchmarkChartPreview,
  buildBenchmarkDemoDetails,
  holdDashboardResults,
  promptForInteger,
} from "@/app/flows/algorithms/shared";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  renderBenchmarkReport,
  renderLearningIntro,
} from "@/app/presenters/algorithms/transcript";
import type {
  AlgorithmDefinitionBase,
  BenchmarkPoint,
} from "@/app/types/algorithms";
import type {
  Demo,
  DemoContext,
  DemoRunResult,
  TranscriptSpeed,
} from "@/app/types/demo";

type PreparedSingleBenchmarkDemo = {
  benchmarkPoints: BenchmarkPoint[];
  transcriptIntro: string[];
  showWorkbench?: () => Promise<void>;
  renderTranscriptDetails: (transcriptSpeed: TranscriptSpeed) => Promise<void>;
};

type SingleBenchmarkDemoOptions<
  TAlgorithm extends AlgorithmDefinitionBase,
  TSelection,
> = {
  select?: (
    context: DemoContext,
    algorithm: TAlgorithm,
  ) => Promise<TSelection | "back">;
  buildSizePrompt: (options: {
    algorithm: TAlgorithm;
    selection: TSelection | undefined;
  }) => string;
  prepare: (options: {
    algorithm: TAlgorithm;
    maxInputSize: number;
    selection: TSelection | undefined;
  }) => Promise<PreparedSingleBenchmarkDemo> | PreparedSingleBenchmarkDemo;
};

export const createSingleBenchmarkDemo = <
  TAlgorithm extends AlgorithmDefinitionBase,
  TSelection,
>(
  algorithm: TAlgorithm,
  options: SingleBenchmarkDemoOptions<TAlgorithm, TSelection>,
): Demo => {
  return {
    key: algorithm.key,
    label: algorithm.label,
    details: buildBenchmarkDemoDetails(algorithm),
    chartPreview: buildBenchmarkChartPreview(algorithm),
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      return getAppWorkflowCoordinator().runLearningWorkflow(
        "benchmark",
        algorithm.label,
        async (workflow) => {
          const selection =
            options.select === undefined
              ? undefined
              : await options.select(context, algorithm);

          if (selection === "back") {
            workflow.send({ type: "BACK" });
            return "back";
          }

          workflow.send({ type: "SCENARIO_SELECTED" });
          const maxInputSize = await promptForInteger(
            context,
            options.buildSizePrompt({ algorithm, selection }),
            algorithm.minInputSize,
            algorithm.maxInputSize,
            algorithm.defaultMaxInputSize,
          );

          if (maxInputSize === "back") {
            workflow.send({ type: "BACK" });
            return "back";
          }

          workflow.send({ type: "INPUT_CONFIRMED" });
          getAppDashboard()?.beginAlgorithmSession(
            algorithm.label,
            buildBenchmarkChartPreview(algorithm),
          );

          const prepared = await options.prepare({
            algorithm,
            maxInputSize,
            selection,
          });

          beginDashboardTranscript(algorithm.label, prepared.transcriptIntro);
          await prepared.showWorkbench?.();
          await renderLearningIntro(algorithm, context.transcriptSpeed);
          await prepared.renderTranscriptDetails(context.transcriptSpeed);
          await renderBenchmarkReport(
            algorithm.label,
            algorithm.complexity.graphOrder,
            prepared.benchmarkPoints,
            context.transcriptSpeed,
          );
          workflow.send({ type: "BENCHMARK_COMPLETED" });
          await holdDashboardResults(algorithm.label);
          workflow.send({ type: "CONTINUE" });
        },
      );
    },
  };
};
