import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getAppDashboard } from "@/app/appDashboard";
import {
  buildReadBody,
  buildSourceBackedLessonOptions,
  type ReadModeContent,
} from "@/app/flows/modes/read";
import { setPinnedBenchmarkReadMode } from "@/app/flows/algorithms/shared";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";

export type BenchmarkRepetitionMeta = {
  floor: number;
  scale: number;
};

type SourceBackedComplexityMeta<TNotation, TOrder> = {
  bestCase: TNotation;
  averageCase: TNotation;
  worstCase: TNotation;
  auxiliarySpace: TNotation;
  graphOrder: TOrder;
};

type SourceBackedDefinitionMeta<TTechnique, TNotation, TOrder> = {
  description: string;
  learningNotes: string[];
  technique: TTechnique;
  complexity: SourceBackedComplexityMeta<TNotation, TOrder>;
  defaults: {
    minInputSize: number;
    defaultMaxInputSize: number;
    maxInputSize: number;
    benchmarkRepetitions: BenchmarkRepetitionMeta;
  };
};

type SourceBackedDefinitionRecord<TTechnique, TNotation, TOrder> = {
  key: string;
  label: string;
  meta: {
    meta: SourceBackedDefinitionMeta<TTechnique, TNotation, TOrder>;
  };
};

type SourceBackedDemo = {
  label: string;
  details?: string | string[];
  run(
    context: DemoContext,
  ): Promise<DemoRunResult | void> | DemoRunResult | void;
};

export const isObjectRecord = (
  value: unknown,
): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

export const ensureString = (
  value: unknown,
  source: string,
  field: string,
): string => {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value;
};

export const ensureInteger = (
  value: unknown,
  source: string,
  field: string,
): number => {
  if (!Number.isInteger(value)) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value as number;
};

export const ensureStringArray = (
  value: unknown,
  source: string,
  field: string,
): string[] => {
  if (
    !Array.isArray(value) ||
    value.some((entry) => typeof entry !== "string")
  ) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value as string[];
};

export const loadModuleRecord = async (
  modulePath: string,
): Promise<Record<string, unknown>> => {
  const absolute = resolve(process.cwd(), modulePath);
  return (await import(pathToFileURL(absolute).href)) as Record<
    string,
    unknown
  >;
};

export const loadModuleFunction = async (
  modulePath: string,
  entry: string,
): Promise<(...args: unknown[]) => unknown> => {
  const mod = await loadModuleRecord(modulePath);
  const candidate = entry === "default" ? mod.default : mod[entry];
  if (typeof candidate !== "function") {
    throw new Error(`${modulePath} does not export a callable "${entry}"`);
  }

  return candidate as (...args: unknown[]) => unknown;
};

export const buildBenchmarkRepetitions = (spec: BenchmarkRepetitionMeta) => {
  return (size: number): number => {
    return Math.max(spec.floor, Math.floor(spec.scale / size));
  };
};

export const buildSourceBackedDefinitionBase = <TTechnique, TNotation, TOrder>(
  record: SourceBackedDefinitionRecord<TTechnique, TNotation, TOrder>,
) => {
  const envelope = record.meta;
  return {
    key: record.key,
    label: record.label,
    description: envelope.meta.description,
    learningNotes: envelope.meta.learningNotes,
    technique: envelope.meta.technique,
    complexity: {
      bestCase: envelope.meta.complexity.bestCase,
      averageCase: envelope.meta.complexity.averageCase,
      worstCase: envelope.meta.complexity.worstCase,
      auxiliarySpace: envelope.meta.complexity.auxiliarySpace,
      graphOrder: envelope.meta.complexity.graphOrder,
    },
    minInputSize: envelope.meta.defaults.minInputSize,
    defaultMaxInputSize: envelope.meta.defaults.defaultMaxInputSize,
    maxInputSize: envelope.meta.defaults.maxInputSize,
    benchmarkRepetitions: buildBenchmarkRepetitions(
      envelope.meta.defaults.benchmarkRepetitions,
    ),
  };
};

const buildMergedBenchmarkLessonBody = (readBody: string[]): string[] => {
  const lines = [...readBody];
  lines.push("");
  lines.push("── Benchmark ──");
  lines.push(
    "Benchmark input is below. Use Up/Down to scroll this section while typing.",
  );
  lines.push(
    "Press Enter to submit the current value. Ctrl-B goes back. Esc quits.",
  );
  return lines;
};

export const runSourceBackedBenchmarkDemo = async (
  context: DemoContext,
  demo: SourceBackedDemo,
  readContent: ReadModeContent,
): Promise<DemoRunResult | void> => {
  const dashboard = getAppDashboard();
  if (dashboard === undefined || !dashboard.available) {
    return demo.run(context);
  }

  const readBody = await buildReadBody(readContent, {
    includeContinueHint: false,
  });
  const lessonBody = buildMergedBenchmarkLessonBody(readBody);
  const detailLines = (
    Array.isArray(demo.details) ? demo.details : [demo.details]
  ).filter((line): line is string => Boolean(line && line.trim().length > 0));
  const stageLabel = detailLines[0] ?? "Source-backed benchmark details.";
  const detailRows: Array<[string, string]> = [["Mode", "Benchmark"]];

  for (const line of detailLines.slice(1)) {
    const segments = line
      .split("·")
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);

    for (const segment of segments) {
      const separatorIndex = segment.indexOf(":");
      if (separatorIndex > 0) {
        detailRows.push([
          segment.slice(0, separatorIndex).trim(),
          segment.slice(separatorIndex + 1).trim(),
        ]);
        continue;
      }

      detailRows.push([`Note ${detailRows.length}`, segment]);
    }
  }

  const restoreReadPane = (): void => {
    dashboard.setSideMetrics({
      title: `Benchmark · ${demo.label}`,
      stageLabel,
      rows: detailRows,
    });
    dashboard.setAuxiliaryPanel(null);
    dashboard.showLesson(
      readContent.title,
      lessonBody,
      buildSourceBackedLessonOptions({ followConsole: true }),
    );
  };

  const promptForSelection: DemoContext["promptForSelection"] = async (
    title,
    options,
    navigation,
  ) => {
    restoreReadPane();
    const selection = await context.promptForSelection(
      title,
      options,
      navigation,
    );

    if (selection !== "back") {
      restoreReadPane();
    }

    return selection;
  };

  const mergedContext: DemoContext = {
    ...context,
    promptForSelection,
    askQuestion: async (question, options) => {
      restoreReadPane();
      const answer = await context.askQuestion(question, {
        ...options,
        preserveMainText: true,
        scrollMainTextWithArrows: true,
        inputLabel: options?.inputLabel ?? "Benchmark input",
      });

      if (!context.isBackCommand(answer)) {
        restoreReadPane();
      }

      return answer;
    },
  };

  restoreReadPane();
  setPinnedBenchmarkReadMode(true);

  try {
    return await demo.run(mergedContext);
  } finally {
    setPinnedBenchmarkReadMode(false);
  }
};
