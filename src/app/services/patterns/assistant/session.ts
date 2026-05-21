import { getAppDashboard } from "@/app/appDashboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  PATTERN_RUN_ASSISTANT_SECTION_ID,
  buildPatternAssistantSection,
  createThinkingLabelRotator,
  type PatternAssistantPendingTurn,
  type PatternAssistantTranscriptTurn,
} from "@/app/services/patterns/assistant/transcript";
import { ensureAiReviewStartupPreflight } from "@/app/services/system/aiPreflight";
import {
  createRunAssistant,
  RUN_ASSISTANT_CAPABILITIES,
} from "@/ai/assistant/run";
import { buildRunAssistantContextPacket } from "@/ai/assistant/run/context";
import { buildRunAssistantPrompt } from "@/ai/assistant/run/prompt";
import {
  normalizeRunAssistantPreview,
  parseRunAssistantQuestion,
} from "@/ai/assistant/run/question";
import { buildRunAssistantUnavailableReply } from "@/ai/assistant/run/policy";
import { createAiSessionFactory } from "@/ai/session/factory";
import { createAiSessionGateway } from "@/ai/session/gateway";
import type { AiSessionRequest, AiSessionTurn } from "@/ai/session/types";

const RUN_ASSISTANT_PLACEHOLDER =
  "Ask about this run screen or press Enter on an empty prompt to continue";
const RUN_ASSISTANT_READY_COPY =
  "Run snapshot ready. Ask the AI assistant below, or press Enter on an empty prompt to continue.";

const isRunAssistantEnabled = (): boolean => {
  return process.env.AI_RUN_ASSISTANT_ENABLED !== "0";
};

const assistantFactory = createAiSessionFactory({
  run: createRunAssistant,
});

export const runPatternAssistantSession = async (options: {
  title: string;
  detailLines: string[];
  runSnapshotLines: string[];
}): Promise<boolean> => {
  const dashboard = getAppDashboard();

  if (
    dashboard === undefined ||
    !dashboard.available ||
    !isRunAssistantEnabled()
  ) {
    return false;
  }

  dashboard.appendLessonLines(["", RUN_ASSISTANT_READY_COPY]);

  const sessionKey = `run-${Date.now().toString(36)}`;
  const transcriptTurns: PatternAssistantTranscriptTurn[] = [];
  const history: AiSessionTurn[] = [];
  const token = dashboard.createWorkflowToken("run-assistant");
  let preflight = undefined as
    | Awaited<ReturnType<typeof ensureAiReviewStartupPreflight>>
    | undefined;

  const isActive = (): boolean => {
    return token.isActive() && dashboard.available;
  };

  const renderSection = (pendingTurn?: PatternAssistantPendingTurn): void => {
    if (!isActive()) {
      return;
    }

    const sectionLines = buildPatternAssistantSection({
      turns: transcriptTurns,
      pendingTurn,
    });

    if (sectionLines.length === 0) {
      dashboard.removeLessonSection(PATTERN_RUN_ASSISTANT_SECTION_ID);
      return;
    }

    dashboard.upsertLessonSection(
      PATTERN_RUN_ASSISTANT_SECTION_ID,
      sectionLines,
    );
  };

  await getAppWorkflowCoordinator().runAssistantWorkflow(
    "run",
    async (workflow) => {
      while (isActive()) {
        const rawQuestion = await dashboard.promptText("", {
          promptStyle: "assistant",
          clearOnSubmit: true,
          preserveMainText: true,
          scrollMainTextWithArrows: true,
          inputLabel: "Ai Assistant",
          placeholder: RUN_ASSISTANT_PLACEHOLDER,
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
          question = parseRunAssistantQuestion(rawQuestion);
          workflow.send({ type: "QUESTION_ACCEPTED" });
        } catch (error) {
          const answer =
            error instanceof Error ? error.message : "Invalid question.";
          workflow.send({ type: "QUESTION_REJECTED", reason: answer });
          transcriptTurns.push({
            candidate: normalizeRunAssistantPreview(rawQuestion),
            answer,
          });
          renderSection();
          workflow.send({ type: "ASK_ANOTHER" });
          continue;
        }

        const pendingTurn: PatternAssistantPendingTurn = {
          candidate: question.normalizedInput,
          answer: "",
          statusLabel: "Thinking...",
        };
        renderSection(pendingTurn);

        if (preflight === undefined) {
          preflight = await ensureAiReviewStartupPreflight();
        }

        if (!isActive()) {
          workflow.send({ type: "EXIT" });
          return;
        }

        if (preflight.mode !== "ready") {
          const answer = buildRunAssistantUnavailableReply(preflight.detail);
          workflow.send({
            type: "PREFLIGHT_BLOCKED",
            reason: preflight.detail,
          });
          transcriptTurns.push({
            candidate: question.normalizedInput,
            answer,
          });
          renderSection();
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
          "run",
          createAiSessionGateway(preflight.config),
        );
        const stopRotatingLabel = createThinkingLabelRotator((label) => {
          if (!isActive()) {
            return;
          }

          pendingTurn.statusLabel = label;
          renderSection(pendingTurn);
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
          const contextPacket = buildRunAssistantContextPacket({
            lessonLines: dashboard.getLessonLines(),
            detailLines: options.detailLines,
            runSnapshotLines: options.runSnapshotLines,
            sessionKey,
            title: options.title,
          });
          const request: AiSessionRequest = {
            mode: "run",
            contextPacket,
            userTurn: {
              rawInput: question.rawInput,
              normalizedInput: question.normalizedInput,
            },
            history,
            capabilities: { ...RUN_ASSISTANT_CAPABILITIES },
            prompt: buildRunAssistantPrompt({
              capabilities: RUN_ASSISTANT_CAPABILITIES,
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
              renderSection(pendingTurn);
              return;
            }

            if (event.type === "answer-delta") {
              stopRotation();
              pendingTurn.answer += event.text;
              renderSection(pendingTurn);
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
          renderSection();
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
              ? buildRunAssistantUnavailableReply(error.message)
              : "AI assistant unavailable for this run screen right now.";
          workflow.fail(error);

          if (!isActive()) {
            workflow.send({ type: "EXIT" });
            return;
          }

          transcriptTurns.push({
            candidate: question.normalizedInput,
            answer,
          });
          renderSection();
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
