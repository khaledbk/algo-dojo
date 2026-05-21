import { getAppDashboard } from "@/app/appDashboard";
import {
  buildReadBody,
  buildSourceBackedLessonOptions,
  type ReadModeContent,
} from "@/app/flows/modes/read";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { projectPathToFileUrl } from "@/app/runtime/project/root";
import type {
  DemoContext,
  DemoRunResult,
  PromptQuestionOptions,
} from "@/app/types/demo";
import type { ModeAdapter } from "@/app/types/topic";
import { LEARNING_MODE } from "@/app/types/topic";

type RunArgumentType = "string" | "number" | "json";

export type RunArgumentSpec = {
  name: string;
  type: RunArgumentType;
  default?: string;
  hint?: string;
};

type Sample = { input: unknown; expected: unknown };

type RunModeContent = {
  title: string;
  key: string;
  label: string;
  category: string;
  summary: string;
  readContent: ReadModeContent;
  args: RunArgumentSpec[];
  learningNotes?: string[];
  samples?: Sample[];
};

const stringifyValue = (value: unknown): string => {
  const json = JSON.stringify(value, null, 2);
  if (json !== undefined) {
    return json;
  }
  return String(value);
};

const splitBlock = (value: unknown): string[] => {
  return stringifyValue(value).split("\n");
};

export const normalizeRunExportName = (key: string): string => {
  return key.replace(/-([a-z0-9])/g, (_, letter: string) => {
    return letter.toUpperCase();
  });
};

export const parseRunArgumentValue = (
  rawValue: string,
  type: RunArgumentType,
): unknown => {
  if (type === "string") {
    return rawValue;
  }

  if (type === "number") {
    const parsed = Number(rawValue.trim());
    if (!Number.isFinite(parsed)) {
      throw new Error("Expected a valid number.");
    }
    return parsed;
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    throw new Error("Expected valid JSON.");
  }
};

export const buildRunInputSnapshot = (
  args: RunArgumentSpec[],
  values: unknown[],
): unknown => {
  if (args.length === 1) {
    return values[0];
  }

  return Object.fromEntries(
    args.map((arg, index) => [arg.name, values[index]]),
  );
};

const cloneJsonValue = <T>(value: T): T => {
  return JSON.parse(JSON.stringify(value)) as T;
};

const buildRunDetailsRows = (
  content: RunModeContent,
  exportName: string,
): Array<[string, string]> => {
  const rows: Array<[string, string]> = [
    ["Category", content.category],
    ["Function", exportName],
  ];

  for (const arg of content.args) {
    rows.push([
      arg.name,
      `${arg.type}${arg.default === undefined ? "" : " · default ready"}`,
    ]);
  }

  return rows;
};

const sourcePathToModuleUrl = (sourcePath: string): string => {
  return projectPathToFileUrl(sourcePath);
};

const findMatchingSample = (
  samples: Sample[] | undefined,
  inputSnapshot: unknown,
): Sample | undefined => {
  const target = JSON.stringify(inputSnapshot);
  return samples?.find((sample) => JSON.stringify(sample.input) === target);
};

const pushBlock = (lines: string[], label: string, value: unknown): void => {
  lines.push(label);
  lines.push(...splitBlock(value));
};

const buildInitialRunLog = (content: RunModeContent): string[] => {
  return [
    `${content.label} is ready to run.`,
    "",
    "The prompt on the left collects one argument at a time.",
    "The latest input and output will stay here.",
  ];
};

export const buildRunLessonBody = (
  readBody: string[],
  args: RunArgumentSpec[],
): string[] => {
  const lines = [...readBody];
  lines.push("");
  lines.push("── Run ──");
  lines.push(
    "Run input is below. Use Up/Down to scroll this section while typing.",
  );
  lines.push(
    "Press Enter to submit the current value. Ctrl-B goes back. Esc quits.",
  );
  if (args.length > 0) {
    lines.push("");
    lines.push("Arguments ready:");
    for (const arg of args) {
      lines.push(`  • ${arg.name}: ${arg.type}`);
    }
  }
  return lines;
};

export const RUN_RERUN_PROMPT_OPTIONS = {
  placeholder: "press enter",
  hint: "Enter submit · Backspace delete · Ctrl-B back · Esc quit",
  preserveMainText: true,
  scrollMainTextWithArrows: true,
} satisfies PromptQuestionOptions;

const runWithTypedArguments = async (
  context: DemoContext,
  content: RunModeContent,
): Promise<DemoRunResult | void> => {
  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "run",
    content.title,
    async (workflow) => {
      const dashboard = getAppDashboard();
      const exportName = normalizeRunExportName(content.key);
      const readBody = await buildReadBody(content.readContent, {
        includeContinueHint: false,
      });
      const lessonBody = buildRunLessonBody(readBody, content.args);

      const renderRunScreen = (): void => {
        if (dashboard === undefined || !dashboard.available) {
          return;
        }

        dashboard.showLesson(
          content.title,
          lessonBody,
          buildSourceBackedLessonOptions(),
        );
        dashboard.setSideMetrics({
          title: `Run · ${content.label}`,
          stageLabel: content.summary,
          rows: buildRunDetailsRows(content, exportName),
        });
      };

      const clearRunScreen = (): void => {
        if (dashboard === undefined || !dashboard.available) {
          return;
        }

        dashboard.setSideMetrics(null);
        dashboard.setAuxiliaryPanel(null);
      };

      renderRunScreen();
      workflow.send({ type: "LESSON_READY" });
      dashboard?.setAuxiliaryPanel({
        title: " Run input/output ",
        lines: buildInitialRunLog(content),
        tone: "cyan",
      });

      if (dashboard === undefined || !dashboard.available) {
        console.log(`\n${content.title}`);
        console.log(lessonBody.join("\n"));
      }

      while (true) {
        const values: unknown[] = [];

        for (const arg of content.args) {
          while (true) {
            const collectedLines = values.map((value, index) => {
              return `${content.args[index]?.name}: ${stringifyValue(value)}`;
            });

            dashboard?.setAuxiliaryPanel({
              title: " Run input/output ",
              lines: [
                ...collectedLines,
                ...(collectedLines.length > 0 ? [""] : []),
                `Waiting for ${arg.name} (${arg.type}).`,
              ],
              tone: "cyan",
            });

            const answer = await context.askQuestion(`Enter ${arg.name}`, {
              placeholder: arg.default,
              hint:
                `${arg.hint ?? "Provide the next function argument."}` +
                (arg.default === undefined
                  ? ""
                  : " Leave blank to use the default.") +
                " Ctrl-B goes back. Esc quits.",
              preserveMainText: true,
              scrollMainTextWithArrows: true,
              inputLabel: `Enter ${arg.name}`,
            });

            if (context.isBackCommand(answer)) {
              workflow.send({ type: "BACK" });
              clearRunScreen();
              return "back";
            }

            const rawValue =
              answer.trim().length === 0 && arg.default !== undefined
                ? arg.default
                : answer;

            try {
              values.push(parseRunArgumentValue(rawValue, arg.type));
              break;
            } catch (error) {
              dashboard?.setAuxiliaryPanel({
                title: " Run input/output ",
                lines: [
                  ...(values.length > 0
                    ? values.map((value, index) => {
                        return `${content.args[index]?.name}: ${stringifyValue(value)}`;
                      })
                    : []),
                  ...(values.length > 0 ? [""] : []),
                  `Invalid ${arg.name}: ${rawValue}`,
                  error instanceof Error ? error.message : String(error),
                ],
                tone: "red",
              });
            }
          }
        }

        workflow.send({ type: "INPUT_CONFIRMED" });
        const inputSnapshot = cloneJsonValue(
          buildRunInputSnapshot(content.args, values),
        );
        const argsBeforeCall = cloneJsonValue(values);

        try {
          const moduleRecord = (await import(
            sourcePathToModuleUrl(content.readContent.sourcePaths[0] ?? "")
          )) as Record<string, unknown>;
          const implementation = moduleRecord[exportName];

          if (typeof implementation !== "function") {
            throw new Error(
              `Expected ${exportName} to be exported from ${content.readContent.sourcePaths[0]}.`,
            );
          }

          const result = await Promise.resolve(
            implementation(...(values as never[])),
          );
          const matchingSample = findMatchingSample(
            content.samples,
            inputSnapshot,
          );
          const mutatedArgs =
            JSON.stringify(argsBeforeCall) === JSON.stringify(values)
              ? undefined
              : cloneJsonValue(buildRunInputSnapshot(content.args, values));

          const lines: string[] = [];
          pushBlock(lines, "Input", inputSnapshot);
          lines.push("");
          pushBlock(lines, "Result", result);

          if (mutatedArgs !== undefined) {
            lines.push("");
            pushBlock(lines, "Post-call input state", mutatedArgs);
          }

          let tone: "cyan" | "green" | "red" = "cyan";
          if (matchingSample !== undefined) {
            const matchesExpected =
              JSON.stringify(matchingSample.expected) ===
              JSON.stringify(result);
            tone = matchesExpected ? "green" : "red";
            lines.push("");
            pushBlock(lines, "Expected", matchingSample.expected);
            lines.push("");
            lines.push(
              matchesExpected
                ? "Status: matches the worked example."
                : "Status: differs from the worked example.",
            );
          }

          dashboard?.setAuxiliaryPanel({
            title: " Run input/output ",
            lines,
            tone,
          });

          if (dashboard === undefined || !dashboard.available) {
            console.log(lines.join("\n"));
          } else {
            renderRunScreen();
          }
        } catch (error) {
          dashboard?.setAuxiliaryPanel({
            title: " Run input/output ",
            lines: [
              "The function could not be executed.",
              error instanceof Error ? error.message : String(error),
            ],
            tone: "red",
          });
          renderRunScreen();
        }
        workflow.send({ type: "RUN_COMPLETED" });

        const nextStep = await context.askQuestion(
          "Press Enter to run again. Use Ctrl-B to go back or Esc to quit.",
          RUN_RERUN_PROMPT_OPTIONS,
        );

        if (context.isBackCommand(nextStep)) {
          workflow.send({ type: "BACK" });
          clearRunScreen();
          return "back";
        }

        workflow.send({ type: "RERUN" });
        renderRunScreen();
      }
    },
  );
};

export const buildRunModeAdapter = (content: RunModeContent): ModeAdapter => {
  return {
    mode: LEARNING_MODE.run,
    hint: "Typed input · live output",
    run: (context) => runWithTypedArguments(context, content),
  };
};
