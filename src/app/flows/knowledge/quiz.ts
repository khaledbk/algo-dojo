import { loadContentRepository } from "@/content/repository";
import type { QuizAnswer, QuizModule, QuizQuestion } from "@/content/types";
import { theme } from "@/utils/terminalTheme";
import {
  formatAnsweredQuestions,
  formatBelowThresholdStatus,
  formatCorrectEvent,
  formatCorrectScoreMessage,
  formatLoadedQuestions,
  formatMissedAnswerMessage,
  formatMissedEvent,
  formatPassStatus,
  formatPassingScoreNotice,
  formatPassingScoreText,
  formatSessionCompletionNotice,
  QUIZ_COPY,
  QUIZ_LEVELS,
  QUIZ_MIXED_EXAM_KEY,
  QUIZ_SETTINGS,
  QUIZ_TARGET_DISTRIBUTION,
} from "@/app/constants/quiz";
import { showScoreboardEntry } from "@/app/flows/scoreboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import { openScoreboardSession } from "@/app/services/scoreboard/runtime";
import type { ScoreboardDetailEntry } from "@/app/services/scoreboard/types";
import type {
  Demo,
  DemoContext,
  DemoRunResult,
  PromptSelectionOptions,
  SelectOption,
} from "@/app/types/demo";
import { getSessionFeedback } from "@/app/session/feedback";
import {
  showSessionDashboard,
  type SessionDashboardSnapshot,
} from "@/app/session/dashboard";

type SessionQuestion = QuizQuestion & {
  moduleLabel: string;
};

export const buildQuizDemoDetails = (module: QuizModule): string[] => {
  return [
    module.description,
    `Questions: ${module.questions.length}`,
    `Passing score target: ${module.passingScore}`,
    "Question order and answer order reshuffle every session.",
  ];
};

export const buildQuizQuestionSelectionNavigation = (question: {
  moduleLabel: string;
  level: QuizQuestion["level"];
  score: number;
}): Pick<
  PromptSelectionOptions,
  "backLabel" | "headerNote" | "preserveSidePane"
> => {
  return {
    backLabel: "Quit this session",
    headerNote: [
      `Module: ${question.moduleLabel}`,
      `Level: ${question.level} | Score: ${question.score}`,
    ],
    preserveSidePane: true,
  };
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

const pickQuestions = (
  questions: SessionQuestion[],
  requestedCount: number,
): SessionQuestion[] => {
  const groupedQuestions = {
    easy: shuffleArray(
      questions.filter((question) => question.level === "easy"),
    ),
    mid: shuffleArray(questions.filter((question) => question.level === "mid")),
    hard: shuffleArray(
      questions.filter((question) => question.level === "hard"),
    ),
  };
  const targetDistribution =
    requestedCount >= 30
      ? QUIZ_TARGET_DISTRIBUTION.mixedExam
      : QUIZ_TARGET_DISTRIBUTION.standard;
  const pickedQuestions: SessionQuestion[] = [];

  for (const level of QUIZ_LEVELS) {
    pickedQuestions.push(
      ...groupedQuestions[level].splice(0, targetDistribution[level]),
    );
  }

  const remainingQuestions = shuffleArray([
    ...groupedQuestions.easy,
    ...groupedQuestions.mid,
    ...groupedQuestions.hard,
  ]);

  while (
    pickedQuestions.length < Math.min(requestedCount, questions.length) &&
    remainingQuestions.length > 0
  ) {
    const nextQuestion = remainingQuestions.shift();

    if (nextQuestion !== undefined) {
      pickedQuestions.push(nextQuestion);
    }
  }

  return shuffleArray(pickedQuestions);
};

const calculatePassingScore = (
  modulePassingScore: number,
  allQuestions: QuizQuestion[],
  selectedQuestions: QuizQuestion[],
): number => {
  const totalPossibleScore = allQuestions.reduce((total, question) => {
    return total + question.score;
  }, 0);
  const selectedPossibleScore = selectedQuestions.reduce((total, question) => {
    return total + question.score;
  }, 0);
  const passingRatio =
    totalPossibleScore === 0 ? 0 : modulePassingScore / totalPossibleScore;

  return Math.max(1, Math.ceil(selectedPossibleScore * passingRatio));
};

const createAnswerOptions = (answers: QuizAnswer[]): SelectOption[] => {
  return shuffleArray(answers).map((answer) => {
    return {
      key: answer.id,
      hint: answer.id,
      label: answer.label,
    };
  });
};

const appendRecentEvent = (events: string[], message: string): string[] => {
  return [...events, message].slice(-QUIZ_SETTINGS.maxRecentEvents);
};

const buildQuizDashboardSnapshot = (options: {
  title: string;
  totalQuestions: number;
  answeredQuestions: number;
  score: number;
  totalPossibleScore: number;
  passingScore: number;
  correctAnswers: number;
  scoreHistory: number[];
  accuracyHistory: number[];
  recentEvents: string[];
}): SessionDashboardSnapshot => {
  const accuracyPercent =
    options.answeredQuestions === 0
      ? 0
      : Math.round((options.correctAnswers / options.answeredQuestions) * 100);

  return {
    title: `${options.title} Dashboard`,
    stageLabel: QUIZ_COPY.stageLabel,
    currentStep: Math.max(options.answeredQuestions, 1),
    totalSteps: options.totalQuestions,
    score: options.score,
    totalPossibleScore: options.totalPossibleScore,
    passingScore: options.passingScore,
    progressPercent: Math.round(
      (options.answeredQuestions / Math.max(options.totalQuestions, 1)) * 100,
    ),
    primaryMetricLabel: "Accuracy",
    primaryMetricPercent: accuracyPercent,
    scoreHistory: options.scoreHistory,
    qualityHistory: options.accuracyHistory,
    outcomeTitles: ["correct", "missed", "remaining"],
    outcomeData: [
      options.correctAnswers,
      Math.max(0, options.answeredQuestions - options.correctAnswers),
      Math.max(0, options.totalQuestions - options.answeredQuestions),
    ],
    summaryRows: [
      [
        QUIZ_COPY.answeredLabel,
        `${options.answeredQuestions} / ${options.totalQuestions}`,
      ],
      [QUIZ_COPY.accuracyLabel, `${accuracyPercent}%`],
      [QUIZ_COPY.needToPassLabel, String(options.passingScore)],
    ],
    recentEvents: options.recentEvents,
  };
};

const runQuizSession = async (
  context: DemoContext,
  title: string,
  questions: SessionQuestion[],
  passingScore: number,
  scoreboardSession: {
    itemId: string;
    label: string;
    topicLabel: string;
  },
): Promise<DemoRunResult | void> => {
  return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
    "quiz",
    title,
    async (workflow) => {
      let score = 0;
      let answeredQuestions = 0;
      let correctAnswers = 0;
      let recentEvents = [
        formatLoadedQuestions(questions.length),
        formatPassingScoreNotice(passingScore),
      ];
      const totalPossibleScore = questions.reduce((total, question) => {
        return total + question.score;
      }, 0);
      const scoreHistory = [0];
      const accuracyHistory = [0];
      const questionEntries: ScoreboardDetailEntry[] = [];
      const scoreboardHandle = openScoreboardSession({
        mode: "quiz",
        itemId: scoreboardSession.itemId,
        label: scoreboardSession.label,
        topicLabel: scoreboardSession.topicLabel,
      });

      const buildScoreboardSnapshot = () => {
        return {
          earnedScore: score,
          possibleScore: totalPossibleScore,
          completionPercent:
            questions.length === 0
              ? 0
              : Math.round((answeredQuestions / questions.length) * 100),
          passed:
            answeredQuestions === questions.length
              ? score >= passingScore
              : null,
          detailSections: [
            {
              id: "questions",
              label: "Answered questions",
              entries: questionEntries,
            },
          ],
        };
      };

      console.log(`\n${theme.section(title)}`);
      console.log(theme.subdued(formatPassingScoreText(passingScore)));
      await showSessionDashboard(
        buildQuizDashboardSnapshot({
          title,
          totalQuestions: questions.length,
          answeredQuestions,
          score,
          totalPossibleScore,
          passingScore,
          correctAnswers,
          scoreHistory,
          accuracyHistory,
          recentEvents,
        }),
        QUIZ_SETTINGS.initialDashboardDelayMs,
      );
      workflow.send({ type: "QUESTIONS_READY" });

      for (const [index, question] of questions.entries()) {
        console.log(
          `\n${theme.section(`Question ${index + 1} / ${questions.length}`)}`,
        );
        console.log(
          theme.subdued(
            `Module: ${question.moduleLabel} | Level: ${question.level} | Score: ${question.score}`,
          ),
        );

        const answerOptions = createAnswerOptions(question.answers);
        const selection = await context.promptForSelection(
          question.prompt,
          answerOptions,
          buildQuizQuestionSelectionNavigation(question),
        );

        if (selection === "back") {
          workflow.send({ type: "BACK" });
          scoreboardHandle?.abandon(buildScoreboardSnapshot());
          return "back";
        }

        workflow.send({ type: "ANSWER_SUBMITTED" });
        answeredQuestions += 1;
        const chosenAnswer = question.answers.find(
          (answer) => answer.id === selection.key,
        );
        const isCorrect = chosenAnswer?.isCorrect === true;
        const scoreDelta = isCorrect ? question.score : 0;

        if (isCorrect) {
          score += question.score;
          correctAnswers += 1;
          questionEntries.push({
            id: question.id,
            label: `Q${index + 1}`,
            status: "correct",
            earnedScore: question.score,
            possibleScore: question.score,
            completed: true,
            note: `answered ${selection.key}`,
          });
          recentEvents = appendRecentEvent(
            recentEvents,
            formatCorrectEvent(index + 1, question.score),
          );
          console.log(theme.success(formatCorrectScoreMessage(question.score)));
        } else {
          const correctAnswer = question.answers.find(
            (answer) => answer.isCorrect,
          );
          questionEntries.push({
            id: question.id,
            label: `Q${index + 1}`,
            status: "missed",
            earnedScore: 0,
            possibleScore: question.score,
            completed: true,
            note: `answered ${selection.key} · correct ${correctAnswer?.id ?? "n/a"}`,
          });
          recentEvents = appendRecentEvent(
            recentEvents,
            formatMissedEvent(
              index + 1,
              correctAnswer?.id ?? "the correct option",
            ),
          );

          console.log(
            theme.warning(
              formatMissedAnswerMessage(correctAnswer?.label ?? "unknown"),
            ),
          );
        }

        workflow.send({ type: "ANSWER_EVALUATED", scoreDelta });
        console.log(theme.subdued(question.explanation));
        scoreHistory.push(score);
        accuracyHistory.push(
          Math.round((correctAnswers / Math.max(answeredQuestions, 1)) * 100),
        );
        scoreboardHandle?.checkpoint(buildScoreboardSnapshot());
        await showSessionDashboard(
          buildQuizDashboardSnapshot({
            title,
            totalQuestions: questions.length,
            answeredQuestions,
            score,
            totalPossibleScore,
            passingScore,
            correctAnswers,
            scoreHistory,
            accuracyHistory,
            recentEvents,
          }),
        );

        if (index < questions.length - 1) {
          workflow.send({ type: "NEXT_QUESTION" });
        }
      }

      const scoreRatio =
        totalPossibleScore === 0 ? 0 : score / totalPossibleScore;
      const passed = score >= passingScore;
      recentEvents = appendRecentEvent(
        recentEvents,
        formatSessionCompletionNotice(passed),
      );
      await showSessionDashboard(
        buildQuizDashboardSnapshot({
          title,
          totalQuestions: questions.length,
          answeredQuestions,
          score,
          totalPossibleScore,
          passingScore,
          correctAnswers,
          scoreHistory,
          accuracyHistory,
          recentEvents,
        }),
        QUIZ_SETTINGS.finalDashboardDelayMs,
      );
      workflow.send({ type: "FINISH" });
      console.log(`\n${theme.section(QUIZ_COPY.sessionSummaryTitle)}`);
      console.log(theme.value(`Score: ${score} / ${totalPossibleScore}`));
      console.log(
        theme.value(
          formatAnsweredQuestions(answeredQuestions, questions.length),
        ),
      );
      console.log(
        passed
          ? theme.success(formatPassStatus(passingScore))
          : theme.warning(formatBelowThresholdStatus(passingScore)),
      );
      console.log(theme.subdued(getSessionFeedback(scoreRatio)));
      scoreboardHandle?.complete(buildScoreboardSnapshot());
      await showScoreboardEntry(context, {
        mode: "quiz",
        itemId: scoreboardSession.itemId,
      });
      return "back";
    },
  );
};

const createQuizDemo = (module: QuizModule): Demo => {
  return {
    key: `quiz-${module.moduleKey}`,
    label: `${module.moduleLabel}`,
    details: buildQuizDemoDetails(module),
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      const selectedQuestions = pickQuestions(
        module.questions.map((question) => {
          return {
            ...question,
            moduleLabel: module.moduleLabel,
          };
        }),
        QUIZ_SETTINGS.batchSize,
      );
      const passingScore = calculatePassingScore(
        module.passingScore,
        module.questions,
        selectedQuestions,
      );

      if (context.hasExitConfirmation()) {
        return runQuizSession(
          context,
          `${module.moduleLabel}`,
          selectedQuestions,
          passingScore,
          {
            itemId: module.moduleKey,
            label: module.moduleLabel,
            topicLabel: module.topic,
          },
        );
      }

      return context.withExitConfirmation(
        {
          message:
            "Leave this quiz session? Your current score and progress for this run will be lost.",
          confirmLabel: "Yes",
          cancelLabel: "No",
        },
        () =>
          runQuizSession(
            context,
            `${module.moduleLabel}`,
            selectedQuestions,
            passingScore,
            {
              itemId: module.moduleKey,
              label: module.moduleLabel,
              topicLabel: module.topic,
            },
          ),
      );
    },
  };
};

export const buildQuizModuleDemos = (modules: QuizModule[]): Demo[] => {
  return modules.map(createQuizDemo);
};

const createMixedExamDemo = (modules: QuizModule[]): Demo => {
  return {
    key: QUIZ_MIXED_EXAM_KEY,
    label: QUIZ_COPY.mixedExamLabel,
    details: [
      `${QUIZ_SETTINGS.mixedExamSize} questions drawn across ${modules.length} QCM modules.`,
      "Question order, module mix, and answer order reshuffle every session.",
      `Passing ratio: ${Math.round(QUIZ_SETTINGS.mixedExamPassingRatio * 100)}% of the sampled score.`,
    ],
    run: async (context: DemoContext): Promise<DemoRunResult | void> => {
      const allQuestions = modules.flatMap((module) => {
        return module.questions.map((question) => {
          return {
            ...question,
            moduleLabel: module.moduleLabel,
          };
        });
      });
      const selectedQuestions = pickQuestions(
        allQuestions,
        QUIZ_SETTINGS.mixedExamSize,
      );
      const possibleScore = selectedQuestions.reduce((total, question) => {
        return total + question.score;
      }, 0);
      const passingScore = Math.max(
        1,
        Math.ceil(possibleScore * QUIZ_SETTINGS.mixedExamPassingRatio),
      );

      if (context.hasExitConfirmation()) {
        return runQuizSession(
          context,
          QUIZ_COPY.mixedExamTitle,
          selectedQuestions,
          passingScore,
          {
            itemId: QUIZ_MIXED_EXAM_KEY,
            label: QUIZ_COPY.mixedExamTitle,
            topicLabel: "Cross-topic",
          },
        );
      }

      return context.withExitConfirmation(
        {
          message:
            "Leave this quiz session? Your current score and progress for this run will be lost.",
          confirmLabel: "Yes",
          cancelLabel: "No",
        },
        () =>
          runQuizSession(
            context,
            QUIZ_COPY.mixedExamTitle,
            selectedQuestions,
            passingScore,
            {
              itemId: QUIZ_MIXED_EXAM_KEY,
              label: QUIZ_COPY.mixedExamTitle,
              topicLabel: "Cross-topic",
            },
          ),
      );
    },
  };
};

const repository = loadContentRepository();

export const quizDemos: Demo[] = [
  createMixedExamDemo(repository.quizModules),
  ...buildQuizModuleDemos(repository.quizModules),
];
