import { assign, createMachine } from "xstate";

type QuizSessionWorkflowContext = {
  title: string | undefined;
  answeredQuestions: number;
  totalScore: number;
  error: string | undefined;
};

type QuizSessionWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "QUESTIONS_READY" }
  | { type: "ANSWER_SUBMITTED" }
  | { type: "ANSWER_EVALUATED"; scoreDelta: number }
  | { type: "NEXT_QUESTION" }
  | { type: "FINISH" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: QuizSessionWorkflowContext = {
  title: undefined,
  answeredQuestions: 0,
  totalScore: 0,
  error: undefined,
};

export const quizSessionWorkflowMachine = createMachine({
  id: "quizSessionWorkflow",
  types: {} as {
    context: QuizSessionWorkflowContext;
    events: QuizSessionWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingQuestions",
      actions: assign(({ event }) => ({
        title: event.title,
        answeredQuestions: 0,
        totalScore: 0,
        error: undefined,
      })),
    },
    RESET: {
      target: ".idle",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    idle: {},
    loadingQuestions: {
      on: {
        QUESTIONS_READY: "askingQuestion",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    askingQuestion: {
      on: {
        ANSWER_SUBMITTED: "evaluatingAnswer",
        BACK: "backedOut",
      },
    },
    evaluatingAnswer: {
      on: {
        ANSWER_EVALUATED: {
          target: "showingFeedback",
          actions: assign(({ context, event }) => ({
            answeredQuestions: context.answeredQuestions + 1,
            totalScore: context.totalScore + event.scoreDelta,
          })),
        },
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    showingFeedback: {
      on: {
        NEXT_QUESTION: "askingQuestion",
        FINISH: "completed",
        BACK: "backedOut",
      },
    },
    completed: {},
    backedOut: {},
    failed: {
      on: {
        RETRY: "loadingQuestions",
      },
    },
  },
});
