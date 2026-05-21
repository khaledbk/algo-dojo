import { theme } from "@/utils/terminalTheme";
import { getAppDashboard } from "@/app/appDashboard";
import { readCatalog } from "@/app/catalog/catalogReader";
import { showScoreboardEntry } from "@/app/flows/scoreboard";
import { QUIZ_MIXED_EXAM_KEY } from "@/app/constants/quiz";
import { quizDemos } from "@/app/flows/knowledge/quiz";
import { assessmentDemos } from "@/app/flows/knowledge/assessment";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  openScoreboardSession,
  withScoreboardScope,
} from "@/app/services/scoreboard/runtime";
import type { ScoreboardDetailEntry } from "@/app/services/scoreboard/types";
import {
  loadAllChallengeManifests,
  type ChallengeManifest,
} from "@/challenges/registry";
import { runChallengeForManifest } from "@/app/flows/modes/challenge";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";

type ExamItem =
  | {
      kind: "quiz";
      itemId: string;
      label: string;
      run: (ctx: DemoContext) => Promise<unknown>;
    }
  | {
      kind: "assessment";
      itemId: string;
      label: string;
      run: (ctx: DemoContext) => Promise<unknown>;
    }
  | {
      kind: "challenge";
      itemId: string;
      label: string;
      manifest: ChallengeManifest;
    };

type ExamPreset = {
  key: string;
  label: string;
  details: string;
  quiz: number;
  assessment: number;
  challenges: number;
  /** Soft time limit in minutes. Display only — exam never auto-cancels. */
  timeBudgetMin: number;
};

type ExamPresetCatalogMeta = {
  details: string;
  quiz: number;
  assessment: number;
  challenges: number;
  timeBudgetMin: number;
};

type ExamPresetEnvelope = {
  key: string;
  label: string;
  meta: ExamPresetCatalogMeta;
};

const BUILTIN_PRESETS: ExamPreset[] = [
  {
    key: "quick",
    label: "Quick exam (≈ 15 min)",
    details: "1 quiz module · 1 assessment module · 1 challenge",
    quiz: 1,
    assessment: 1,
    challenges: 1,
    timeBudgetMin: 15,
  },
  {
    key: "standard",
    label: "Standard exam (≈ 45 min)",
    details: "2 quiz modules · 2 assessment modules · 2 challenges",
    quiz: 2,
    assessment: 2,
    challenges: 2,
    timeBudgetMin: 45,
  },
  {
    key: "full",
    label: "Full exam (≈ 90 min)",
    details: "3 quiz modules · 3 assessment modules · 3 challenges",
    quiz: 3,
    assessment: 3,
    challenges: 3,
    timeBudgetMin: 90,
  },
];

const isExamPresetCatalogMeta = (
  value: unknown,
): value is ExamPresetCatalogMeta => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ExamPresetCatalogMeta>;
  return (
    typeof candidate.details === "string" &&
    typeof candidate.quiz === "number" &&
    typeof candidate.assessment === "number" &&
    typeof candidate.challenges === "number" &&
    typeof candidate.timeBudgetMin === "number"
  );
};

const isExamPresetEnvelope = (value: unknown): value is ExamPresetEnvelope => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ExamPresetEnvelope>;
  return (
    typeof candidate.key === "string" &&
    typeof candidate.label === "string" &&
    isExamPresetCatalogMeta(candidate.meta)
  );
};

const loadExamPresets = (): ExamPreset[] => {
  const section = readCatalog().sections.find(
    (entry) => entry.section === "exams",
  );
  if (section === undefined) {
    return BUILTIN_PRESETS;
  }

  const catalogPresets = section.categories.flatMap((category) => {
    return category.items.flatMap((item) => {
      if (!isExamPresetEnvelope(item.meta)) {
        return [];
      }

      return [
        {
          key: item.key,
          label: item.label,
          details: item.meta.meta.details,
          quiz: item.meta.meta.quiz,
          assessment: item.meta.meta.assessment,
          challenges: item.meta.meta.challenges,
          timeBudgetMin: item.meta.meta.timeBudgetMin,
        },
      ];
    });
  });

  return catalogPresets.length > 0 ? catalogPresets : BUILTIN_PRESETS;
};

const PRESETS: ExamPreset[] = loadExamPresets();

const resolveQuizExamItemId = (demoKey: string): string => {
  return demoKey === QUIZ_MIXED_EXAM_KEY
    ? demoKey
    : demoKey.replace(/^quiz-/, "");
};

const resolveAssessmentExamItemId = (demoKey: string): string => {
  return demoKey.replace(/^assessment-/, "");
};

const sampleN = <T>(items: T[], count: number): T[] => {
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};

const buildItems = (preset: ExamPreset): ExamItem[] => {
  const quiz = sampleN(quizDemos, preset.quiz).map((demo): ExamItem => {
    return {
      kind: "quiz",
      itemId: resolveQuizExamItemId(demo.key),
      label: demo.label,
      run: (ctx) => demo.run(ctx),
    };
  });
  const assessment = sampleN(assessmentDemos, preset.assessment).map(
    (demo): ExamItem => {
      return {
        kind: "assessment",
        itemId: resolveAssessmentExamItemId(demo.key),
        label: demo.label,
        run: (ctx) => demo.run(ctx),
      };
    },
  );
  const challenges = sampleN(
    loadAllChallengeManifests(),
    preset.challenges,
  ).map((manifest): ExamItem => {
    return {
      kind: "challenge",
      itemId: manifest.key,
      label: manifest.title,
      manifest,
    };
  });
  return [...quiz, ...assessment, ...challenges];
};

const formatElapsed = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

const runOneItem = async (
  context: DemoContext,
  item: ExamItem,
): Promise<{ completed: boolean }> => {
  const dashboard = getAppDashboard();
  if (dashboard?.available) {
    dashboard.startLogSection(`Exam · ${item.kind} · ${item.label}`);
  }

  if (item.kind === "challenge") {
    const result = await runChallengeForManifest(context, item.manifest);
    return { completed: result !== "back" };
  }

  const result = await item.run(context);
  return { completed: result !== "back" };
};

export const runExamWithPreset = async (
  context: DemoContext,
  presetKey: string,
): Promise<DemoRunResult | void> => {
  const preset = PRESETS.find((entry) => entry.key === presetKey);
  if (preset === undefined) {
    return "back";
  }

  const runExamSession = async (): Promise<DemoRunResult | void> => {
    return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
      "exam",
      preset.label,
      async (workflow) => {
        workflow.send({ type: "PRESET_SELECTED" });
        return withScoreboardScope<DemoRunResult | void>(
          {
            kind: "exam",
            itemId: preset.key,
            label: preset.label,
          },
          async (): Promise<DemoRunResult | void> => {
            const items = buildItems(preset);
            const dashboard = getAppDashboard();
            const startedAt = Date.now();
            const scoreboardHandle = openScoreboardSession({
              mode: "exam",
              itemId: preset.key,
              label: preset.label,
              topicLabel: "Presets",
            });
            const itemEntries: ScoreboardDetailEntry[] = [];

            const buildScoreboardSnapshot = () => {
              return {
                earnedScore: completed,
                possibleScore: Math.max(items.length, 1),
                completionPercent:
                  items.length === 0
                    ? 0
                    : Math.round((completed / items.length) * 100),
                passed:
                  completed === items.length
                    ? Math.round(
                        (completed / Math.max(1, items.length)) * 100,
                      ) >= 70
                    : null,
                detailSections: [
                  {
                    id: "items",
                    label: "Exam items",
                    entries: itemEntries,
                  },
                ],
              };
            };

            if (dashboard?.available) {
              dashboard.startLogSection(`Exam · ${preset.label}`);
              dashboard.log(
                theme.section(
                  `Exam started — ${items.length} items, soft budget ${preset.timeBudgetMin} min.`,
                ),
              );
            } else {
              console.log(
                theme.section(
                  `\nExam · ${preset.label} — ${items.length} items`,
                ),
              );
            }
            workflow.send({ type: "EXAM_READY" });

            let completed = 0;

            for (const [index, item] of items.entries()) {
              const elapsed = formatElapsed(Date.now() - startedAt);
              const header = `Item ${index + 1}/${items.length} · ${item.kind} · elapsed ${elapsed}`;

              if (dashboard?.available) {
                dashboard.log(theme.section(header));
              } else {
                console.log(`\n${theme.section(header)}`);
              }

              const outcome = await runOneItem(context, item);
              if (!outcome.completed) {
                workflow.send({ type: "BACK" });
                itemEntries.push({
                  id: `${item.kind}-${index + 1}`,
                  label: item.label,
                  status: "stopped",
                  earnedScore: 0,
                  possibleScore: 1,
                  completed: false,
                  note: item.kind,
                  contextRef: `${item.kind}:${item.itemId}`,
                });
                scoreboardHandle?.abandon(buildScoreboardSnapshot());
                return "back";
              }

              completed += 1;
              workflow.send({ type: "ITEM_COMPLETED" });
              itemEntries.push({
                id: `${item.kind}-${index + 1}`,
                label: item.label,
                status: "completed",
                earnedScore: 1,
                possibleScore: 1,
                completed: true,
                note: item.kind,
                contextRef: `${item.kind}:${item.itemId}`,
              });
              scoreboardHandle?.checkpoint(buildScoreboardSnapshot());

              if (index < items.length - 1) {
                workflow.send({ type: "NEXT_ITEM" });
              }
            }

            const totalElapsed = formatElapsed(Date.now() - startedAt);
            const completionPercent = Math.round(
              (completed / Math.max(1, items.length)) * 100,
            );
            const verdict = completionPercent >= 70 ? "PASS" : "REVIEW";
            const summary = [
              "── Exam summary ──",
              `Items completed: ${completed}/${items.length} (${completionPercent}%)`,
              `Total time: ${totalElapsed} (soft budget ${preset.timeBudgetMin} min)`,
              `Verdict: ${verdict}`,
              "",
              "Per-item scores were captured by each module's grader (see the activity log above).",
              "The exam composer does not aggregate per-item AI scores in this MVP — that is a follow-up.",
            ];

            if (dashboard?.available) {
              dashboard.showLesson(`Exam · ${preset.label} — Result`, summary);
              await dashboard.waitForContinue();
            } else {
              console.log(summary.join("\n"));
              await context.askQuestion("Press Enter to continue", {
                placeholder: "press enter",
              });
            }
            workflow.send({ type: "FINISH" });

            scoreboardHandle?.complete(buildScoreboardSnapshot());
            await showScoreboardEntry(context, {
              mode: "exam",
              itemId: preset.key,
            });

            return "back";
          },
        );
      },
    );
  };

  if (context.hasExitConfirmation()) {
    return runExamSession();
  }

  return context.withExitConfirmation(
    {
      message:
        "Leave this exam session? Your current score and progress for this run will be lost.",
      confirmLabel: "Yes, leave this exam",
      cancelLabel: "No, continue this exam",
    },
    runExamSession,
  );
};

export const EXAM_PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  details: string;
  quiz: number;
  assessment: number;
  challenges: number;
  timeBudgetMin: number;
}> = PRESETS.map((preset) => {
  return {
    key: preset.key,
    label: preset.label,
    details: preset.details,
    quiz: preset.quiz,
    assessment: preset.assessment,
    challenges: preset.challenges,
    timeBudgetMin: preset.timeBudgetMin,
  };
});
