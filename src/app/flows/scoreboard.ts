import { getAppDashboard } from "@/app/appDashboard";
import { loadScoreboardDetailQuestionPreviews } from "@/ai/assistant/scoreboard/context";
import type {
  DashboardLessonRenderer,
  DashboardSideMetrics,
} from "@/app/dashboard/types";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";
import { theme } from "@/utils/terminalTheme";
import { getScoreboardRuntime } from "@/app/services/scoreboard/runtime";
import { buildScoreboardItemView } from "@/app/services/scoreboard/presentation";
import { runScoreboardAssistantSession } from "@/app/services/scoreboard/assistant/session";
import type { ScoreboardMode } from "@/app/services/scoreboard/types";

type ScoreboardEntryReference = {
  mode: ScoreboardMode;
  itemId: string;
};

type ScoreboardEntryView = {
  title: string;
  sideMetrics: DashboardSideMetrics | null;
  lines: string[];
  renderer?: DashboardLessonRenderer;
};

const buildMissingScoreboardView = (
  reference: ScoreboardEntryReference,
): ScoreboardEntryView => {
  return {
    title: `Scoreboard · ${reference.itemId}`,
    sideMetrics: null,
    lines: [
      "No scoreboard data is available for this item yet.",
      "Finish a quiz, assessment module, challenge, or exam to create the first encrypted local record.",
    ],
  };
};

export const showScoreboardEntry = async (
  context: DemoContext,
  reference: ScoreboardEntryReference,
): Promise<void> => {
  const runtime = getScoreboardRuntime();
  const summary = runtime?.getSummary();
  const modeSummary = summary?.modes[reference.mode];
  const itemSummary = modeSummary?.items.find((item) => {
    return item.itemId === reference.itemId;
  });
  const questionPreviews =
    itemSummary === undefined
      ? []
      : await loadScoreboardDetailQuestionPreviews(itemSummary);
  const view: ScoreboardEntryView =
    modeSummary !== undefined && itemSummary !== undefined
      ? buildScoreboardItemView({
          modeSummary,
          itemSummary,
          questionPreviews,
        })
      : buildMissingScoreboardView(reference);
  const dashboard = getAppDashboard();

  if (dashboard?.available) {
    dashboard.setSideMetrics(view.sideMetrics);
    dashboard.showLesson(view.title, view.lines, {
      followConsole: false,
      renderer: view.renderer,
    });
    const assistantShown =
      itemSummary === undefined
        ? false
        : await runScoreboardAssistantSession({
            itemSummary,
            title: view.title,
            lessonLines: view.lines,
            sideMetrics: view.sideMetrics,
          });

    if (!assistantShown) {
      await dashboard.waitForContinue();
    }

    dashboard.setAuxiliaryPanel(null);
    dashboard.setSideMetrics(null);
    return;
  }

  console.log(`\n${theme.section(view.title)}`);
  console.log(view.lines.join("\n"));
  await context.askQuestion("Press Enter to continue", {
    placeholder: "press enter",
  });
};

export const runScoreboardEntry = async (
  context: DemoContext,
  reference: ScoreboardEntryReference,
): Promise<DemoRunResult | void> => {
  const runtime = getScoreboardRuntime();
  const summary = runtime?.getSummary();
  const modeSummary = summary?.modes[reference.mode];
  const itemSummary = modeSummary?.items.find((item) => {
    return item.itemId === reference.itemId;
  });
  const questionPreviews =
    itemSummary === undefined
      ? []
      : await loadScoreboardDetailQuestionPreviews(itemSummary);
  const view: ScoreboardEntryView =
    modeSummary !== undefined && itemSummary !== undefined
      ? buildScoreboardItemView({
          modeSummary,
          itemSummary,
          questionPreviews,
        })
      : buildMissingScoreboardView(reference);

  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "scoreboard",
    view.title,
    async (workflow) => {
      const dashboard = getAppDashboard();

      if (dashboard?.available) {
        dashboard.setSideMetrics(view.sideMetrics);
        dashboard.showLesson(view.title, view.lines, {
          followConsole: false,
          renderer: view.renderer,
        });
        workflow.send({ type: "ENTRY_READY" });

        const assistantShown =
          itemSummary === undefined
            ? false
            : await runScoreboardAssistantSession({
                itemSummary,
                title: view.title,
                lessonLines: view.lines,
                sideMetrics: view.sideMetrics,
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

      console.log(`\n${theme.section(view.title)}`);
      console.log(view.lines.join("\n"));
      workflow.send({ type: "ENTRY_READY" });
      await context.askQuestion("Press Enter to continue", {
        placeholder: "press enter",
      });
      workflow.send({ type: "CONTINUE" });
      return "back";
    },
  );
};
