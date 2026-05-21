/**
 * PatternTopicSource
 * Builds source-backed pattern topics directly from catalog metadata.
 */

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getAppDashboard } from "@/app/appDashboard";
import type { DashboardSideMetrics } from "@/app/dashboard/types";
import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  buildReadBody,
  buildSourceBackedLessonOptions,
  type ReadModeContent,
} from "@/app/flows/modes/read";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  buildPatternMenuDetails,
  buildPatternRunLog,
} from "@/app/services/patterns/presentation";
import { runPatternAssistantSession } from "@/app/services/patterns/assistant/session";
import { captureConsoleRun } from "@/app/services/patterns/runCapture";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";
import {
  LEARNING_MODE,
  TOPIC_GROUP,
  TOPIC_GROUP_PREVIEW,
  type Topic,
} from "@/app/types/topic";

type PatternKeyType = {
  name: string;
  role: string;
};

type PatternMeta = {
  order?: number;
  summary: string[];
  keyTypes: PatternKeyType[];
  example: string[];
  runEntry: string;
  tags?: string[];
};

type PatternEnvelope = {
  key: string;
  category: string;
  label: string;
  module: string;
  entry?: string;
  meta: PatternMeta;
};

const PATTERN_CATEGORY_LABEL: Record<string, string> = {
  gof: "Gang-of-Four",
};

const PATTERN_LEARNING_NOTES = [
  "The right-side pane captures a worked run snapshot for this pattern.",
  "Look for the SRP, OCP, and DIP principles applied here.",
];

const isObjectRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const ensureStringArray = (
  value: unknown,
  source: string,
  field: string,
): string[] => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((entry) => typeof entry !== "string")
  ) {
    throw new Error(`${source} is missing ${field}`);
  }

  return value as string[];
};

const ensurePatternKeyTypes = (
  value: unknown,
  source: string,
): PatternKeyType[] => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${source} is missing meta.keyTypes`);
  }

  return value.map((entry) => {
    if (!isObjectRecord(entry)) {
      throw new Error(`${source} is missing meta.keyTypes`);
    }

    if (typeof entry.name !== "string" || typeof entry.role !== "string") {
      throw new Error(`${source} is missing meta.keyTypes`);
    }

    return { name: entry.name, role: entry.role };
  });
};

const ensurePatternEnvelope = (
  envelope: PatternEnvelope,
  source: string,
): PatternEnvelope => {
  ensureStringArray(envelope.meta.summary, source, "meta.summary");
  ensureStringArray(envelope.meta.example, source, "meta.example");
  ensurePatternKeyTypes(envelope.meta.keyTypes, source);

  if (
    typeof envelope.meta.runEntry !== "string" ||
    envelope.meta.runEntry.length === 0
  ) {
    throw new Error(`${source} is missing meta.runEntry`);
  }

  return envelope;
};

const loadModuleRecord = async (
  modulePath: string,
): Promise<Record<string, unknown>> => {
  const absolute = resolve(process.cwd(), modulePath);
  return (await import(pathToFileURL(absolute).href)) as Record<
    string,
    unknown
  >;
};

const loadModuleFunction = async (
  modulePath: string,
  entry: string,
): Promise<() => Promise<void> | void> => {
  const mod = await loadModuleRecord(modulePath);
  const candidate = mod[entry];
  if (typeof candidate !== "function") {
    throw new Error(`${modulePath} does not export a callable "${entry}"`);
  }

  return candidate as () => Promise<void> | void;
};

const buildMergedPatternLessonBody = (readBody: string[]): string[] => {
  const lines = [...readBody];
  lines.push("");
  lines.push("── Run example ──");
  lines.push(
    "The worked run snapshot stays in the lower-right pane while you read the source.",
  );
  return lines;
};

const buildPatternAssistantDetails = (
  patternKey: string,
  label: string,
): string[] => {
  const lines = [...TOPIC_GROUP_PREVIEW[TOPIC_GROUP.patterns], "", label];
  const patternDetails = buildPatternMenuDetails(patternKey);

  if (patternDetails !== undefined && patternDetails.length > 0) {
    lines.push("", ...patternDetails);
  }

  return lines;
};

const buildPatternSideMetrics = (pattern: {
  label: string;
  category: string;
  module: string;
  summary: string[];
  keyTypes: PatternKeyType[];
}): DashboardSideMetrics => {
  const rows: Array<[string, string]> = [
    ["Category", pattern.category],
    ["Source", pattern.module],
    ["Intent", pattern.summary[0] ?? "See the lesson pane for the overview."],
  ];

  for (const [index, line] of pattern.summary.slice(1).entries()) {
    rows.push([`Note ${index + 2}`, line]);
  }

  rows.push([
    "Key types",
    pattern.keyTypes.map((entry) => entry.name).join(", ") || "n/a",
  ]);

  return {
    title: `Run · ${pattern.label}`,
    stageLabel: `${pattern.category} pattern`,
    rows,
  };
};

const runSourceBackedPatternDemo = async (
  context: DemoContext,
  runExample: () => Promise<void> | void,
  readContent: ReadModeContent,
  pattern: {
    key: string;
    label: string;
    category: string;
    module: string;
    summary: string[];
    keyTypes: PatternKeyType[];
  },
): Promise<DemoRunResult | void> => {
  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "run",
    readContent.title,
    async (workflow) => {
      const dashboard = getAppDashboard();
      const readBody = await buildReadBody(readContent, {
        includeContinueHint: false,
      });
      const lessonBody = buildMergedPatternLessonBody(readBody);
      const detailLines = buildPatternAssistantDetails(
        pattern.key,
        pattern.label,
      );

      if (dashboard !== undefined && dashboard.available) {
        dashboard.setSideMetrics(buildPatternSideMetrics(pattern));
        dashboard.showLesson(
          readContent.title,
          lessonBody,
          buildSourceBackedLessonOptions(),
        );
        workflow.send({ type: "LESSON_READY" });
        workflow.send({ type: "INPUT_CONFIRMED" });
        dashboard.setAuxiliaryPanel({
          title: " Run example ",
          lines: [
            "Running the worked example...",
            "The latest snapshot will stay here.",
          ],
          tone: "yellow",
        });

        let snapshotLines: string[];
        try {
          const { lines } = await captureConsoleRun(async () => {
            await runExample();
          });

          const snapshot = buildPatternRunLog(lines);
          snapshotLines =
            snapshot.length > 0
              ? snapshot
              : ["The example completed without console output."];
          dashboard.setAuxiliaryPanel({
            title: " Run example ",
            lines: snapshotLines,
            tone: snapshot.length > 0 ? "cyan" : "yellow",
          });
        } catch (error) {
          snapshotLines = [
            "The worked example could not be executed.",
            error instanceof Error ? error.message : String(error),
          ];
          dashboard.setAuxiliaryPanel({
            title: " Run example ",
            lines: snapshotLines,
            tone: "red",
          });
        }
        workflow.send({ type: "RUN_COMPLETED" });

        const assistantShown = await runPatternAssistantSession({
          title: readContent.title,
          detailLines,
          runSnapshotLines: snapshotLines,
        });

        if (assistantShown) {
          workflow.send({ type: "OPEN_ASSISTANT" });
          workflow.send({ type: "ASSISTANT_DONE" });
        } else {
          await dashboard.waitForContinue();
          workflow.send({ type: "CONTINUE" });
        }

        dashboard.setAuxiliaryPanel(null);
        dashboard.setSideMetrics(null);
        return "back";
      }

      console.log(`\n${readContent.title}`);
      console.log(lessonBody.join("\n"));
      workflow.send({ type: "LESSON_READY" });
      workflow.send({ type: "INPUT_CONFIRMED" });

      try {
        const { lines } = await captureConsoleRun(async () => {
          await runExample();
        });
        const snapshot = buildPatternRunLog(lines);
        if (snapshot.length > 0) {
          console.log("\nRun example");
          console.log(snapshot.join("\n"));
        }
      } catch (error) {
        console.log("\nRun example");
        console.log("The worked example could not be executed.");
        console.log(error instanceof Error ? error.message : String(error));
      }
      workflow.send({ type: "RUN_COMPLETED" });

      await context.askQuestion("Press Enter to continue", {
        placeholder: "press enter",
      });
      workflow.send({ type: "CONTINUE" });
      return "back";
    },
  );
};

const categoryLabelFor = (category: string): string => {
  return PATTERN_CATEGORY_LABEL[category] ?? category;
};

export const patternTopicSource: TopicSource<PatternEnvelope> = {
  section: "patterns",
  metadataRoot: "metadata/patterns",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    const envelope = validateAgainst<PatternEnvelope>("pattern", raw, source);
    return ensurePatternEnvelope(envelope, source);
  },

  async resolveEntry(record: MetadataRecord<PatternEnvelope>) {
    await assertExports(record.meta.module, [
      record.meta.entry ?? null,
      record.meta.meta.runEntry,
    ]);
  },

  toTopic(record: MetadataRecord<PatternEnvelope>): Topic {
    return {
      key: record.key,
      label: record.label,
      group: TOPIC_GROUP.patterns,
      category: categoryLabelFor(record.category),
      description: record.meta.meta.summary.join(" "),
      modes: [
        {
          mode: LEARNING_MODE.run,
          hint: "Source · worked example",
          run: async (context) => {
            const runExample = await loadModuleFunction(
              record.meta.module,
              record.meta.meta.runEntry,
            );

            return runSourceBackedPatternDemo(
              context,
              runExample,
              {
                title: `Read · ${record.label}`,
                sourcePaths: [record.meta.module],
                learningNotes: PATTERN_LEARNING_NOTES,
              },
              {
                key: record.key,
                label: record.label,
                category: categoryLabelFor(record.category),
                module: record.meta.module,
                summary: record.meta.meta.summary,
                keyTypes: record.meta.meta.keyTypes,
              },
            );
          },
        },
      ],
    };
  },
};
