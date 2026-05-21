import { getAppDashboard } from "@/app/appDashboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  BENCHMARK_ASSISTANT_SECTION_ID,
  buildBenchmarkAssistantSection,
  createThinkingLabelRotator,
  type BenchmarkAssistantPendingTurn,
  type BenchmarkAssistantTranscriptTurn,
} from "@/app/services/benchmarks/assistant/transcript";
import { ensureAiReviewStartupPreflight } from "@/app/services/system/aiPreflight";
import { buildBenchmarkAssistantContextPacket } from "@/ai/assistant/benchmark/context";
import {
  BENCHMARK_ASSISTANT_CAPABILITIES,
  createBenchmarkAssistant,
} from "@/ai/assistant/benchmark";
import { buildBenchmarkAssistantPrompt } from "@/ai/assistant/benchmark/prompt";
import {
  normalizeBenchmarkAssistantPreview,
  parseBenchmarkAssistantQuestion,
} from "@/ai/assistant/benchmark/question";
import { buildBenchmarkAssistantUnavailableReply } from "@/ai/assistant/benchmark/policy";
import { createAiSessionFactory } from "@/ai/session/factory";
import { createAiSessionGateway } from "@/ai/session/gateway";
import type { AiSessionRequest, AiSessionTurn } from "@/ai/session/types";

const BENCHMARK_ASSISTANT_PLACEHOLDER =
  "Ask about this benchmark or press Enter on an empty prompt to continue";

const isBenchmarkAssistantEnabled = (): boolean => {
  return process.env.AI_BENCHMARK_ASSISTANT_ENABLED !== "0";
};

const assistantFactory = createAiSessionFactory({
  benchmark: createBenchmarkAssistant,
});

export const runBenchmarkAssistantSession = async (
  title: string,
): Promise<void> => {
  const dashboard = getAppDashboard();

  if (
    dashboard === undefined ||
    !dashboard.available ||
    !isBenchmarkAssistantEnabled()
  ) {
    return;
  }

  const sessionKey = `benchmark-${Date.now().toString(36)}`;
  const transcriptTurns: BenchmarkAssistantTranscriptTurn[] = [];
  const history: AiSessionTurn[] = [];
  const token = dashboard.createWorkflowToken("benchmark-assistant");
  let preflight = undefined as
    | Awaited<ReturnType<typeof ensureAiReviewStartupPreflight>>
    | undefined;

  const isActive = (): boolean => {
    return token.isActive() && dashboard.available;
  };

  const renderSection = (pendingTurn?: BenchmarkAssistantPendingTurn): void => {
    if (!isActive()) {
      return;
    }

    const sectionLines = buildBenchmarkAssistantSection({
      turns: transcriptTurns,
      pendingTurn,
    });

    if (sectionLines.length === 0) {
      dashboard.removeLessonSection(BENCHMARK_ASSISTANT_SECTION_ID);
      return;
    }

    dashboard.upsertLessonSection(BENCHMARK_ASSISTANT_SECTION_ID, sectionLines);
  };

  await getAppWorkflowCoordinator().runAssistantWorkflow(
    "benchmark",
    async (workflow) => {
      while (isActive()) {
        const rawQuestion = await dashboard.promptText("", {
          promptStyle: "assistant",
          clearOnSubmit: true,
          preserveMainText: true,
          scrollMainTextWithArrows: true,
          inputLabel: "Ai Assistant",
          placeholder: BENCHMARK_ASSISTANT_PLACEHOLDER,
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
          question = parseBenchmarkAssistantQuestion(rawQuestion);
          workflow.send({ type: "QUESTION_ACCEPTED" });
        } catch (error) {
          const answer =
            error instanceof Error ? error.message : "Invalid question.";
          workflow.send({ type: "QUESTION_REJECTED", reason: answer });
          transcriptTurns.push({
            candidate: normalizeBenchmarkAssistantPreview(rawQuestion),
            answer,
          });
          renderSection();
          workflow.send({ type: "ASK_ANOTHER" });
          continue;
        }

        const pendingTurn: BenchmarkAssistantPendingTurn = {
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
          const answer = buildBenchmarkAssistantUnavailableReply(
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
          "benchmark",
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
          const contextPacket = buildBenchmarkAssistantContextPacket({
            lessonLines: dashboard.getLessonLines(),
            sessionKey,
            title,
          });
          const request: AiSessionRequest = {
            mode: "benchmark",
            contextPacket,
            userTurn: {
              rawInput: question.rawInput,
              normalizedInput: question.normalizedInput,
            },
            history,
            capabilities: { ...BENCHMARK_ASSISTANT_CAPABILITIES },
            prompt: buildBenchmarkAssistantPrompt({
              capabilities: BENCHMARK_ASSISTANT_CAPABILITIES,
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
              ? buildBenchmarkAssistantUnavailableReply(error.message)
              : "AI assistant unavailable for this benchmark right now.";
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
};
