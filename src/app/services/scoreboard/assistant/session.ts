import { getAppDashboard } from "@/app/appDashboard";
import type { DashboardSideMetrics } from "@/app/dashboard/types";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  buildScoreboardAssistantSection,
  createThinkingLabelRotator,
  SCOREBOARD_ASSISTANT_SECTION_ID,
  type ScoreboardAssistantPendingTurn,
  type ScoreboardAssistantTranscriptTurn,
} from "@/app/services/scoreboard/assistant/transcript";
import type { ScoreboardItemSummary } from "@/app/services/scoreboard/types";
import { ensureAiReviewStartupPreflight } from "@/app/services/system/aiPreflight";
import { buildScoreboardAssistantContextPacket } from "@/ai/assistant/scoreboard/context";
import {
  createScoreboardAssistant,
  SCOREBOARD_ASSISTANT_CAPABILITIES,
} from "@/ai/assistant/scoreboard";
import { buildScoreboardAssistantPrompt } from "@/ai/assistant/scoreboard/prompt";
import {
  normalizeScoreboardAssistantPreview,
  parseScoreboardAssistantQuestion,
} from "@/ai/assistant/scoreboard/question";
import { buildScoreboardAssistantUnavailableReply } from "@/ai/assistant/scoreboard/policy";
import { createAiSessionFactory } from "@/ai/session/factory";
import { createAiSessionGateway } from "@/ai/session/gateway";
import type { AiSessionRequest, AiSessionTurn } from "@/ai/session/types";

const SCOREBOARD_ASSISTANT_PLACEHOLDER =
  "Ask about this score or press Enter on an empty prompt to continue";

const isScoreboardAssistantEnabled = (): boolean => {
  return process.env.AI_SCOREBOARD_ASSISTANT_ENABLED !== "0";
};

const assistantFactory = createAiSessionFactory({
  scoreboard: createScoreboardAssistant,
});

export const runScoreboardAssistantSession = async (options: {
  itemSummary: ScoreboardItemSummary;
  title: string;
  lessonLines: string[];
  sideMetrics: DashboardSideMetrics | null;
}): Promise<boolean> => {
  const dashboard = getAppDashboard();

  if (
    dashboard === undefined ||
    !dashboard.available ||
    !isScoreboardAssistantEnabled()
  ) {
    return false;
  }

  const transcriptTurns: ScoreboardAssistantTranscriptTurn[] = [];
  const history: AiSessionTurn[] = [];
  const sessionKey = `scoreboard-${Date.now().toString(36)}`;
  const token = dashboard.createWorkflowToken("scoreboard-assistant");
  let preflight = undefined as
    | Awaited<ReturnType<typeof ensureAiReviewStartupPreflight>>
    | undefined;
  let contextPacket = undefined as
    | Awaited<ReturnType<typeof buildScoreboardAssistantContextPacket>>
    | undefined;

  const isActive = (): boolean => {
    return token.isActive() && dashboard.available;
  };

  const renderTranscript = (
    pendingTurn?: ScoreboardAssistantPendingTurn,
  ): void => {
    if (!isActive()) {
      return;
    }

    const sectionLines = buildScoreboardAssistantSection({
      turns: transcriptTurns,
      pendingTurn,
    });

    if (sectionLines.length === 0) {
      dashboard.removeLessonSection(SCOREBOARD_ASSISTANT_SECTION_ID);
      return;
    }

    dashboard.upsertLessonSection(
      SCOREBOARD_ASSISTANT_SECTION_ID,
      sectionLines,
    );
  };

  dashboard.setAuxiliaryPanel(null);

  await getAppWorkflowCoordinator().runAssistantWorkflow(
    "scoreboard",
    async (workflow) => {
      while (isActive()) {
        const rawQuestion = await dashboard.promptText("", {
          promptStyle: "assistant",
          promptPane: "side",
          clearOnSubmit: true,
          preserveMainText: true,
          scrollMainTextWithArrows: true,
          inputLabel: "Ai Assistant",
          placeholder: SCOREBOARD_ASSISTANT_PLACEHOLDER,
          minRows: 3,
        });

        if (!isActive()) {
          workflow.send({ type: "EXIT" });
          return;
        }

        if (rawQuestion === "back" || rawQuestion.trim().length === 0) {
          workflow.send({ type: "EXIT" });
          return;
        }

        workflow.send({
          type: "QUESTION_RECEIVED",
          question: rawQuestion,
        });

        let question;

        try {
          question = parseScoreboardAssistantQuestion(rawQuestion);
          workflow.send({ type: "QUESTION_ACCEPTED" });
        } catch (error) {
          const answer =
            error instanceof Error ? error.message : "Invalid question.";
          workflow.send({ type: "QUESTION_REJECTED", reason: answer });
          transcriptTurns.push({
            candidate: normalizeScoreboardAssistantPreview(rawQuestion),
            answer,
          });
          renderTranscript();
          workflow.send({ type: "ASK_ANOTHER" });
          continue;
        }

        const pendingTurn: ScoreboardAssistantPendingTurn = {
          candidate: question.normalizedInput,
          answer: "",
          statusLabel: "Thinking...",
        };
        renderTranscript(pendingTurn);

        if (preflight === undefined) {
          preflight = await ensureAiReviewStartupPreflight();
        }

        if (contextPacket === undefined) {
          contextPacket = await buildScoreboardAssistantContextPacket({
            itemSummary: options.itemSummary,
            lessonLines: options.lessonLines,
            sideMetrics: options.sideMetrics,
            sessionKey,
            title: options.title,
          });
        }

        if (!isActive()) {
          workflow.send({ type: "EXIT" });
          return;
        }

        if (preflight.mode !== "ready") {
          const answer = buildScoreboardAssistantUnavailableReply(
            preflight.detail,
          );
          workflow.send({
            type: "PREFLIGHT_BLOCKED",
            reason: preflight.detail,
          });
          transcriptTurns.push({
            candidate: question.normalizedInput,
            answer,
          });
          renderTranscript();
          history.push({
            speaker: "candidate",
            text: question.normalizedInput,
          });
          history.push({ speaker: "ai-assistant", text: answer });
          workflow.send({ type: "ASK_ANOTHER" });
          continue;
        }

        workflow.send({ type: "PREFLIGHT_READY" });
        const assistant = assistantFactory.create(
          "scoreboard",
          createAiSessionGateway(preflight.config),
        );
        const stopRotatingLabel = createThinkingLabelRotator((label) => {
          if (!isActive()) {
            return;
          }

          pendingTurn.statusLabel = label;
          renderTranscript(pendingTurn);
        });
        let rotationStopped = false;
        const stopRotation = (): void => {
          if (rotationStopped) {
            return;
          }

          rotationStopped = true;
          stopRotatingLabel();
        };

        try {
          const request: AiSessionRequest = {
            mode: "scoreboard",
            contextPacket,
            userTurn: {
              rawInput: question.rawInput,
              normalizedInput: question.normalizedInput,
            },
            history,
            capabilities: { ...SCOREBOARD_ASSISTANT_CAPABILITIES },
            prompt: buildScoreboardAssistantPrompt({
              capabilities: SCOREBOARD_ASSISTANT_CAPABILITIES,
              contextPacket,
              history,
              question,
            }),
          };
          const finalAnswer = await assistant.run(request, (event) => {
            if (!isActive()) {
              return;
            }

            if (event.type === "status") {
              pendingTurn.statusLabel = event.label;
              renderTranscript(pendingTurn);
              return;
            }

            if (event.type === "answer-delta") {
              stopRotation();
              pendingTurn.answer += event.text;
              renderTranscript(pendingTurn);
            }
          });

          stopRotation();
          if (!isActive()) {
            workflow.send({ type: "EXIT" });
            return;
          }

          workflow.send({ type: "ANSWER_COMPLETED" });
          transcriptTurns.push({
            candidate: question.normalizedInput,
            answer: finalAnswer,
          });
          renderTranscript();
          history.push({
            speaker: "candidate",
            text: question.normalizedInput,
          });
          history.push({ speaker: "ai-assistant", text: finalAnswer });
          workflow.send({ type: "ASK_ANOTHER" });
        } catch (error) {
          stopRotation();
          const answer =
            error instanceof Error
              ? buildScoreboardAssistantUnavailableReply(error.message)
              : "AI assistant unavailable for this scoreboard right now.";
          workflow.fail(error);

          if (!isActive()) {
            workflow.send({ type: "EXIT" });
            return;
          }

          transcriptTurns.push({
            candidate: question.normalizedInput,
            answer,
          });
          renderTranscript();
          history.push({
            speaker: "candidate",
            text: question.normalizedInput,
          });
          history.push({ speaker: "ai-assistant", text: answer });
          workflow.send({ type: "ASK_ANOTHER" });
        }
      }

      workflow.send({ type: "EXIT" });
    },
  );

  return true;
};
