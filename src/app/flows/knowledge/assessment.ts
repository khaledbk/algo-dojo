import { createAssessmentAnswerGrader } from "@/ai/grader";
import { getAppDashboard } from "@/app/appDashboard";
import {
  createAiReviewSessionGateway,
  ensureAiReviewStartupPreflight,
} from "@/app/services/system/aiPreflight";
import { loadContentRepository } from "@/content/repository";
import type { AssessmentModule, AssessmentQuestion } from "@/content/types";
import { resolvePromptBackNavigation } from "@/app/shell/prompt/navigation";
import { theme } from "@/utils/terminalTheme";
import type { Demo, DemoContext, DemoRunResult } from "@/app/types/demo";
import { showScoreboardEntry } from "@/app/flows/scoreboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { openScoreboardSession } from "@/app/services/scoreboard/runtime";
import type { ScoreboardDetailEntry } from "@/app/services/scoreboard/types";
import {
  getAttemptMultiplier,
  getSessionFeedback,
} from "@/app/session/feedback";
import {
  showSessionDashboard,
  type SessionDashboardSnapshot,
} from "@/app/session/dashboard";

const MAX_RECENT_EVENTS = 5;
const ASSESSMENT_PROMPT_HINT =
  "Enter submit · Shift+Enter newline · Backspace delete · Ctrl-B back · Esc quit";

export const buildAssessmentDemoDetails = (
  module: AssessmentModule,
): string[] => {
  return [
    module.description,
    `Questions: ${module.questions.length}`,
    `Max attempts per question: ${module.maxAttempts}`,
    "Question order reshuffles each session before the AI review starts.",
  ];
};

const shuffleArray = <T>(values: T[]): T[] => {
  const result = [...values];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const temporary = result[index];
    result[index] = result[swapIndex];
    result[swapIndex] = temporary;
  }

  return result;
};

const appendRecentEvent = (events: string[], message: string): string[] => {
  return [...events, message].slice(-MAX_RECENT_EVENTS);
};

const buildReviewModeLabel = (
  reviewEnabled: boolean,
  reviewModel: string,
): string => {
  return reviewEnabled ? reviewModel : "heuristic fallback";
};

const buildReviewProgressMessage = (options: {
  questionIndex: number;
  attemptNumber: number;
  reviewEnabled: boolean;
  reviewModel: string;
}): string => {
  if (options.reviewEnabled) {
    return `AI review Q${options.questionIndex + 1} · attempt ${options.attemptNumber} · ${options.reviewModel}`;
  }

  return `Review Q${options.questionIndex + 1} · attempt ${options.attemptNumber} · heuristic fallback`;
};

const buildAssessmentAnswerPrompt = (options: {
  questionIndex: number;
  questionCount: number;
  question: AssessmentQuestion;
  attemptNumber: number;
  maxAttempts: number;
}): string => {
  return [
    `Question ${options.questionIndex + 1}/${options.questionCount}`,
    `Level: ${options.question.level} | Score: ${options.question.score} | Attempt ${options.attemptNumber}/${options.maxAttempts}`,
    "",
    options.question.prompt,
  ].join("\n");
};

const buildAssessmentLessonBody = (options: {
  module: AssessmentModule;
  questionIndex: number;
  questionCount: number;
  question: AssessmentQuestion;
  attemptNumber: number;
  maxAttempts: number;
}): string[] => {
  return [
    options.module.description,
    "",
    ...buildAssessmentAnswerPrompt({
      questionIndex: options.questionIndex,
      questionCount: options.questionCount,
      question: options.question,
      attemptNumber: options.attemptNumber,
      maxAttempts: options.maxAttempts,
    }).split("\n"),
    "",
    "Write your answer in the prompt below. The activity log keeps the latest grader feedback.",
  ];
};

const buildAssessmentDashboardSnapshot = (options: {
  module: AssessmentModule;
  answeredQuestions: number;
  acceptedQuestions: number;
  score: number;
  totalPossibleScore: number;
  attemptsUsed: number;
  averageCoveragePercent: number;
  lastConfidence: string;
  reviewModeLabel: string;
  scoreHistory: number[];
  coverageHistory: number[];
  recentEvents: string[];
}): SessionDashboardSnapshot => {
  return {
    title: `${options.module.moduleLabel} Dashboard`,
    stageLabel: "Assessment",
    currentStep: Math.max(options.answeredQuestions, 1),
    totalSteps: options.module.questions.length,
    score: options.score,
    totalPossibleScore: options.totalPossibleScore,
    passingScore: options.module.passingScore,
    progressPercent: Math.round(
      (options.answeredQuestions /
        Math.max(options.module.questions.length, 1)) *
        100,
    ),
    primaryMetricLabel: "Coverage",
    primaryMetricPercent: options.averageCoveragePercent,
    scoreHistory: options.scoreHistory,
    qualityHistory: options.coverageHistory,
    outcomeTitles: ["accepted", "blocked", "remaining"],
    outcomeData: [
      options.acceptedQuestions,
      Math.max(0, options.answeredQuestions - options.acceptedQuestions),
      Math.max(0, options.module.questions.length - options.answeredQuestions),
    ],
    summaryRows: [
      ["Model", options.reviewModeLabel],
      ["Attempts used", String(options.attemptsUsed)],
      ["Average coverage", `${options.averageCoveragePercent}%`],
      ["Last confidence", options.lastConfidence],
    ],
    recentEvents: options.recentEvents,
  };
};

const runAssessmentSession = async (
  context: DemoContext,
  module: AssessmentModule,
  questions: AssessmentQuestion[],
  scoreboardSession: {
    itemId: string;
    label: string;
    topicLabel: string;
  },
): Promise<DemoRunResult | void> => {
  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "assessment",
    module.moduleLabel,
    async (workflow) => {
      const aiPreflight = await ensureAiReviewStartupPreflight();
      const reviewEnabled = aiPreflight.mode === "ready";
      const reviewModeLabel = buildReviewModeLabel(
        reviewEnabled,
        aiPreflight.config.model,
      );
      const gradeAssessmentAnswer = createAssessmentAnswerGrader(
        createAiReviewSessionGateway(aiPreflight),
      );
      let awardedScore = 0;
      let answeredQuestions = 0;
      let acceptedQuestions = 0;
      let attemptsUsed = 0;
      let recentEvents = [
        `Loaded ${questions.length} assessment questions.`,
        `Review model: ${reviewModeLabel}.`,
      ];
      const totalPossibleScore = questions.reduce((total, question) => {
        return total + question.score;
      }, 0);
      const scoreHistory = [0];
      const coverageHistory = [0];
      let lastConfidence = "n/a";
      const questionEntries: ScoreboardDetailEntry[] = [];
      const scoreboardHandle = openScoreboardSession({
        mode: "assessment",
        itemId: scoreboardSession.itemId,
        label: scoreboardSession.label,
        topicLabel: scoreboardSession.topicLabel,
      });

      const upsertQuestionEntry = (entry: ScoreboardDetailEntry): void => {
        const index = questionEntries.findIndex((item) => item.id === entry.id);

        if (index === -1) {
          questionEntries.push(entry);
          return;
        }

        questionEntries[index] = entry;
      };

      const averageCoveragePercent = (): number => {
        return Math.round(
          coverageHistory.reduce((total, value) => total + value, 0) /
            Math.max(coverageHistory.length, 1),
        );
      };

      const buildScoreboardSnapshot = () => {
        return {
          earnedScore: awardedScore,
          possibleScore: totalPossibleScore,
          completionPercent:
            questions.length === 0
              ? 0
              : Math.round((answeredQuestions / questions.length) * 100),
          passed:
            answeredQuestions === questions.length
              ? awardedScore >= module.passingScore
              : null,
          detailSections: [
            {
              id: "questions",
              label: "Assessment questions",
              entries: questionEntries,
            },
          ],
        };
      };

      console.log(`\n${theme.section(module.moduleLabel)}`);
      console.log(
        theme.subdued(
          `AI review ${reviewEnabled ? "enabled" : "fallback only"}. Press Esc to quit the session at any time.`,
        ),
      );
      await showSessionDashboard(
        buildAssessmentDashboardSnapshot({
          module,
          answeredQuestions,
          acceptedQuestions,
          score: awardedScore,
          totalPossibleScore,
          attemptsUsed,
          averageCoveragePercent: 0,
          lastConfidence,
          reviewModeLabel,
          scoreHistory,
          coverageHistory,
          recentEvents,
        }),
        700,
      );
      workflow.send({ type: "QUESTIONS_READY" });

      for (const [questionIndex, question] of questions.entries()) {
        console.log(
          `\n${theme.section(`Question ${questionIndex + 1} / ${questions.length}`)}`,
        );
        console.log(
          theme.subdued(
            `Level: ${question.level} | Score: ${question.score} | Attempts: ${module.maxAttempts}`,
          ),
        );
        console.log(theme.value(question.prompt));

        let passedQuestion = false;

        for (
          let attemptNumber = 1;
          attemptNumber <= module.maxAttempts;
          attemptNumber += 1
        ) {
          getAppDashboard()?.showLesson(
            `${module.moduleLabel} · Assessment`,
            buildAssessmentLessonBody({
              module,
              questionIndex,
              questionCount: questions.length,
              question,
              attemptNumber,
              maxAttempts: module.maxAttempts,
            }),
            {
              followConsole: false,
            },
          );

          const answer = await context.askQuestion(
            buildAssessmentAnswerPrompt({
              questionIndex,
              questionCount: questions.length,
              question,
              attemptNumber,
              maxAttempts: module.maxAttempts,
            }),
            {
              hint: ASSESSMENT_PROMPT_HINT,
              multiline: true,
              minRows: 5,
              preserveMainText: true,
              scrollMainTextWithArrows: true,
            },
          );

          const backNavigation = resolvePromptBackNavigation(
            answer,
            context.isBackCommand,
          );

          if (backNavigation === "confirmed") {
            workflow.send({ type: "BACK" });
            scoreboardHandle?.abandon(buildScoreboardSnapshot());
            return "back";
          }

          if (backNavigation === "requested") {
            const confirmed = await context.confirmExit();

            if (!confirmed) {
              continue;
            }

            workflow.send({ type: "BACK" });
            scoreboardHandle?.abandon(buildScoreboardSnapshot());
            return "back";
          }

          workflow.send({ type: "ANSWER_SUBMITTED" });
          console.log(
            theme.subdued(
              reviewEnabled
                ? `AI reviewer is analyzing your answer with ${aiPreflight.config.model}...`
                : "Checking your answer with the local heuristic fallback...",
            ),
          );
          const stopActivitySpinner = getAppDashboard()?.startActivitySpinner(
            buildReviewProgressMessage({
              questionIndex,
              attemptNumber,
              reviewEnabled,
              reviewModel: aiPreflight.config.model,
            }),
          );
          let grade;
          try {
            grade = await gradeAssessmentAnswer(question, answer);
          } finally {
            stopActivitySpinner?.();
          }
          attemptsUsed += 1;
          lastConfidence = grade.confidence;
          coverageHistory.push(Math.round(grade.coverageScore * 100));
          workflow.send({ type: "REVIEW_READY", accepted: grade.passed });

          if (grade.passed) {
            const earnedPoints = Math.max(
              1,
              Math.round(question.score * getAttemptMultiplier(attemptNumber)),
            );

            awardedScore += earnedPoints;
            answeredQuestions += 1;
            acceptedQuestions += 1;
            passedQuestion = true;
            scoreHistory.push(awardedScore);
            upsertQuestionEntry({
              id: question.id,
              label: `Q${questionIndex + 1}`,
              status: "accepted",
              earnedScore: earnedPoints,
              possibleScore: question.score,
              completed: true,
              note: `attempt ${attemptNumber}/${module.maxAttempts} · coverage ${Math.round(grade.coverageScore * 100)}%`,
            });
            recentEvents = appendRecentEvent(
              recentEvents,
              `Q${questionIndex + 1}: accepted on attempt ${attemptNumber} with ${Math.round(grade.coverageScore * 100)}% coverage.`,
            );
            console.log(theme.success(`Accepted. +${earnedPoints} points.`));
            console.log(theme.subdued(grade.feedback));

            if (grade.matchedRubricItems.length > 0) {
              console.log(
                theme.subdued(
                  `Matched rubric: ${grade.matchedRubricItems.join(" | ")}`,
                ),
              );
            }

            if (grade.usedFallback) {
              getAppDashboard()?.log(
                grade.fallbackReason === undefined
                  ? "AI review fallback engaged during assessment grading."
                  : `AI review fallback · ${grade.fallbackReason}`,
              );
              console.log(
                theme.warning(
                  grade.fallbackReason === undefined
                    ? "Used the local heuristic fallback because the AI grader was unavailable."
                    : `Used the local heuristic fallback: ${grade.fallbackReason}`,
                ),
              );
            }

            await showSessionDashboard(
              buildAssessmentDashboardSnapshot({
                module,
                answeredQuestions,
                acceptedQuestions,
                score: awardedScore,
                totalPossibleScore,
                attemptsUsed,
                averageCoveragePercent: averageCoveragePercent(),
                lastConfidence,
                reviewModeLabel,
                scoreHistory,
                coverageHistory,
                recentEvents,
              }),
            );
            scoreboardHandle?.checkpoint(buildScoreboardSnapshot());

            if (questionIndex < questions.length - 1) {
              workflow.send({ type: "NEXT_QUESTION" });
            }
            break;
          }

          upsertQuestionEntry({
            id: question.id,
            label: `Q${questionIndex + 1}`,
            status:
              attemptNumber === module.maxAttempts ? "blocked" : "retrying",
            earnedScore: 0,
            possibleScore: question.score,
            completed: attemptNumber === module.maxAttempts,
            note: `attempt ${attemptNumber}/${module.maxAttempts} · coverage ${Math.round(grade.coverageScore * 100)}%`,
          });
          recentEvents = appendRecentEvent(
            recentEvents,
            `Q${questionIndex + 1}: attempt ${attemptNumber} missed with ${Math.round(grade.coverageScore * 100)}% coverage.`,
          );
          console.log(theme.warning(grade.feedback));

          if (grade.usedFallback) {
            getAppDashboard()?.log(
              grade.fallbackReason === undefined
                ? "AI review fallback engaged during assessment grading."
                : `AI review fallback · ${grade.fallbackReason}`,
            );
            console.log(
              theme.warning(
                grade.fallbackReason === undefined
                  ? "Used the local heuristic fallback because the AI grader was unavailable."
                  : `Used the local heuristic fallback: ${grade.fallbackReason}`,
              ),
            );
          }

          if (attemptNumber === module.maxAttempts) {
            console.log(
              theme.warning(
                `Moving on. The reference answer focused on: ${question.referenceAnswer}`,
              ),
            );
          }

          await showSessionDashboard(
            buildAssessmentDashboardSnapshot({
              module,
              answeredQuestions,
              acceptedQuestions,
              score: awardedScore,
              totalPossibleScore,
              attemptsUsed,
              averageCoveragePercent: averageCoveragePercent(),
              lastConfidence,
              reviewModeLabel,
              scoreHistory,
              coverageHistory,
              recentEvents,
            }),
          );
          scoreboardHandle?.checkpoint(buildScoreboardSnapshot());

          if (attemptNumber < module.maxAttempts) {
            workflow.send({ type: "NEXT_ATTEMPT" });
          }
        }

        if (!passedQuestion) {
          answeredQuestions += 1;
          scoreHistory.push(awardedScore);
          scoreboardHandle?.checkpoint(buildScoreboardSnapshot());

          if (questionIndex < questions.length - 1) {
            workflow.send({ type: "NEXT_QUESTION" });
          }
        }
      }

      const scoreRatio =
        totalPossibleScore === 0 ? 0 : awardedScore / totalPossibleScore;
      const passed = awardedScore >= module.passingScore;
      recentEvents = appendRecentEvent(
        recentEvents,
        passed
          ? "Assessment session finished above the pass line."
          : "Assessment session finished below the pass line.",
      );
      await showSessionDashboard(
        buildAssessmentDashboardSnapshot({
          module,
          answeredQuestions,
          acceptedQuestions,
          score: awardedScore,
          totalPossibleScore,
          attemptsUsed,
          averageCoveragePercent: averageCoveragePercent(),
          lastConfidence,
          reviewModeLabel,
          scoreHistory,
          coverageHistory,
          recentEvents,
        }),
        1200,
      );
      workflow.send({ type: "FINISH" });
      console.log(`\n${theme.section("Session summary")}`);
      console.log(
        theme.value(`Score: ${awardedScore} / ${totalPossibleScore}`),
      );
      console.log(
        theme.value(
          `Answered questions: ${answeredQuestions} / ${questions.length}`,
        ),
      );
      console.log(
        passed
          ? theme.success(`Status: pass (threshold ${module.passingScore})`)
          : theme.warning(`Status: below threshold ${module.passingScore}`),
      );
      console.log(theme.subdued(getSessionFeedback(scoreRatio)));
      scoreboardHandle?.complete(buildScoreboardSnapshot());
      await showScoreboardEntry(context, {
        mode: "assessment",
        itemId: scoreboardSession.itemId,
      });
      return "back";
    },
  );
};

const createAssessmentDemo = (module: AssessmentModule): Demo => {
  return {
    key: `assessment-${module.moduleKey}`,
    label: `${module.moduleLabel} Assessment Questions`,
    details: buildAssessmentDemoDetails(module),
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      const shuffledQuestions = shuffleArray(module.questions);

      if (context.hasExitConfirmation()) {
        return runAssessmentSession(context, module, shuffledQuestions, {
          itemId: module.moduleKey,
          label: module.moduleLabel,
          topicLabel: module.topic,
        });
      }

      return context.withExitConfirmation(
        {
          message:
            "Leave this assessment session? Your current score and progress for this run will be lost.",
          confirmLabel: "Yes",
          cancelLabel: "No",
        },
        () =>
          runAssessmentSession(context, module, shuffledQuestions, {
            itemId: module.moduleKey,
            label: module.moduleLabel,
            topicLabel: module.topic,
          }),
      );
    },
  };
};

export const buildAssessmentModuleDemos = (
  modules: AssessmentModule[],
): Demo[] => {
  return modules.map(createAssessmentDemo);
};

const repository = loadContentRepository();

export const assessmentDemos: Demo[] = buildAssessmentModuleDemos(
  repository.assessmentModules,
);
