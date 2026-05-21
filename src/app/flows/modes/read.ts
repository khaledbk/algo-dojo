import { getAppDashboard } from "@/app/appDashboard";
import type { DashboardLessonOptions } from "@/app/dashboard/types";
import { highlightSourceForReadMode } from "@/app/presenters/sourceHighlight";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { readProjectFiles } from "@/app/services/source/sourceLoader";
import type { DemoContext, DemoRunResult } from "@/app/types/demo";
import type { ModeAdapter } from "@/app/types/topic";
import { LEARNING_MODE } from "@/app/types/topic";

export type ReadModeContent = {
  /** Title shown at the top of the lesson pane. */
  title: string;
  /** Optional intro shown before the source code (markdown-ish). */
  intro?: string[];
  /** Project-relative source paths to display. */
  sourcePaths: string[];
  /** Optional template/snippet bodies displayed under the source. */
  templates?: Array<{ label: string; body: string }>;
  /** Optional learning notes — bullet points displayed at the bottom. */
  learningNotes?: string[];
};

const renderHeader = (line: string): string => {
  return `\u001b[36m${line}\u001b[0m`;
};

const renderBullet = (line: string): string => {
  return `  • ${line}`;
};

export const buildReadBody = async (
  content: ReadModeContent,
  options?: { includeContinueHint?: boolean },
): Promise<string[]> => {
  const sections: string[] = [];

  if (content.intro !== undefined && content.intro.length > 0) {
    sections.push(...content.intro);
    sections.push("");
  }

  sections.push(renderHeader("── Source ──"));
  const source = await readProjectFiles(content.sourcePaths, {
    renderFile: async ({ path, content: sourceCode }) => {
      return highlightSourceForReadMode({
        path,
        code: [`// ── ${path} ──`, sourceCode].join("\n"),
      });
    },
  });
  sections.push(source);

  if (content.templates !== undefined) {
    for (const template of content.templates) {
      sections.push("");
      sections.push(renderHeader(`── Template: ${template.label} ──`));
      sections.push(
        await highlightSourceForReadMode({
          path: template.label,
          code: template.body,
        }),
      );
    }
  }

  if (content.learningNotes !== undefined && content.learningNotes.length > 0) {
    sections.push("");
    sections.push(renderHeader("── Learning notes ──"));
    for (const note of content.learningNotes) {
      sections.push(renderBullet(note));
    }
  }

  if (options?.includeContinueHint !== false) {
    sections.push("");
    sections.push("Press Enter to return to the mode picker.");
  }

  return sections;
};

export const buildSourceBackedLessonOptions = (
  options?: Pick<DashboardLessonOptions, "followConsole">,
): DashboardLessonOptions => {
  return {
    followConsole: options?.followConsole ?? false,
    renderer: "code",
  };
};

const runReadMode = async (
  context: DemoContext,
  content: ReadModeContent,
): Promise<DemoRunResult | void> => {
  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "read",
    content.title,
    async (workflow) => {
      const dashboard = getAppDashboard();
      const body = await buildReadBody(content);

      if (dashboard !== undefined && dashboard.available) {
        dashboard.showLesson(
          content.title,
          body,
          buildSourceBackedLessonOptions(),
        );
        workflow.send({ type: "LESSON_READY" });
        await dashboard.waitForContinue();
        workflow.send({ type: "CONTINUE" });
        return "back";
      }

      console.log(`\n${content.title}`);
      console.log(body.join("\n"));
      workflow.send({ type: "LESSON_READY" });
      await context.askQuestion("Press Enter to continue", {
        placeholder: "press enter",
      });
      workflow.send({ type: "CONTINUE" });
      return "back";
    },
  );
};

/**
 * Build a Read mode adapter for an algorithm or topic from a content spec.
 */
export const buildReadModeAdapter = (content: ReadModeContent): ModeAdapter => {
  return {
    mode: LEARNING_MODE.read,
    hint: "Source · template · notes",
    run: (context) => runReadMode(context, content),
  };
};
