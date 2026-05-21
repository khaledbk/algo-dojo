import { theme } from "@/utils/terminalTheme";
import { getAppDashboard } from "@/app/appDashboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { runBenchmarkAssistantSession } from "@/app/services/benchmarks/assistant/session";
import {
  formatIntegerPromptError,
  PLAYGROUND_COPY,
} from "@/app/constants/playground";
import type { AlgorithmDefinitionBase } from "@/app/types/algorithms";
import type { DemoChartPreview, DemoContext } from "@/app/types/demo";

export const BACK_TO_DEMO_MENU_LABEL = PLAYGROUND_COPY.backToDemoMenuLabel;

let pinnedBenchmarkReadMode = false;

export const setPinnedBenchmarkReadMode = (active: boolean): void => {
  pinnedBenchmarkReadMode = active;
};

export const buildBenchmarkDemoDetails = (
  algorithm: Pick<
    AlgorithmDefinitionBase,
    "description" | "technique" | "complexity" | "learningNotes"
  >,
): string[] => {
  const details = [
    algorithm.description,
    `Technique: ${algorithm.technique} · Expected growth: ${algorithm.complexity.graphOrder}`,
  ];

  if (algorithm.learningNotes[0] !== undefined) {
    details.push(algorithm.learningNotes[0]);
  }

  return details;
};

export const buildComparisonDemoDetails = (options: {
  categoryLabel: string;
  algorithmCount: number;
  defaultMaxLength: number;
  extraNote?: string;
}): string[] => {
  const details = [
    `Benchmark ${options.algorithmCount} ${options.categoryLabel} algorithms on the same input sizes.`,
    `Default max size: ${options.defaultMaxLength} · Use compare mode to judge relative growth and latest timings.`,
  ];

  if (options.extraNote !== undefined) {
    details.push(options.extraNote);
  }

  return details;
};

export const buildBenchmarkChartPreview = (
  algorithm: Pick<
    AlgorithmDefinitionBase,
    | "label"
    | "complexity"
    | "minInputSize"
    | "defaultMaxInputSize"
    | "maxInputSize"
  >,
): DemoChartPreview => {
  return {
    kind: "benchmark",
    title: algorithm.label,
    minInputSize: algorithm.minInputSize,
    maxPreviewSize: Math.min(
      algorithm.defaultMaxInputSize,
      algorithm.maxInputSize,
    ),
    series: [
      {
        label: algorithm.label,
        graphOrder: algorithm.complexity.graphOrder,
      },
    ],
  };
};

export const buildComparisonChartPreview = (options: {
  title: string;
  defaultMaxLength: number;
  algorithms: Array<
    Pick<
      AlgorithmDefinitionBase,
      "label" | "complexity" | "minInputSize" | "maxInputSize"
    >
  >;
}): DemoChartPreview => {
  return {
    kind: "comparison",
    title: options.title,
    minInputSize: Math.max(
      ...options.algorithms.map((algorithm) => algorithm.minInputSize),
    ),
    maxPreviewSize: Math.min(
      options.defaultMaxLength,
      ...options.algorithms.map((algorithm) => algorithm.maxInputSize),
    ),
    series: options.algorithms.map((algorithm) => {
      return {
        label: algorithm.label,
        graphOrder: algorithm.complexity.graphOrder,
      };
    }),
  };
};

export const beginDashboardTranscript = (
  title: string,
  lines: string[] = [...PLAYGROUND_COPY.defaultTranscriptLines],
): void => {
  const dashboard = getAppDashboard();
  if (dashboard === undefined || !dashboard.available) {
    return;
  }

  if (pinnedBenchmarkReadMode) {
    dashboard.appendLessonLines(["", "── Transcript helper ──", ...lines]);
    return;
  }

  dashboard.showLesson(`${title} Transcript`, lines);
};

export const holdDashboardResults = async (title: string): Promise<void> => {
  const dashboard = getAppDashboard();
  if (dashboard === undefined || !dashboard.available) {
    return;
  }

  dashboard.appendLessonLines(["", PLAYGROUND_COPY.resultsReady]);
  getAppWorkflowCoordinator().sendActiveLearningEvent({
    type: "OPEN_ASSISTANT",
  });
  await runBenchmarkAssistantSession(title);
  getAppWorkflowCoordinator().sendActiveLearningEvent({
    type: "ASSISTANT_DONE",
  });
};

export const promptForInteger = async (
  context: DemoContext,
  prompt: string,
  min: number,
  max: number,
  defaultValue: number,
): Promise<number | "back"> => {
  while (true) {
    const rawAnswer = (
      await context.askQuestion(prompt, {
        placeholder: String(defaultValue),
        hint: `Press Enter for ${defaultValue}. Ctrl-B goes back. Esc quits.`,
        inputLabel: "Benchmark size",
        minRows: 2,
      })
    ).trim();

    if (context.isBackCommand(rawAnswer)) {
      return "back";
    }

    const answer = rawAnswer.length === 0 ? String(defaultValue) : rawAnswer;
    const value = Number(answer);

    if (Number.isInteger(value) && value >= min && value <= max) {
      return value;
    }

    console.log(theme.warning(formatIntegerPromptError(min, max)));
  }
};
