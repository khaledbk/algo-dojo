import { assign, createMachine } from "xstate";

type AssessmentSessionWorkflowContext = {
  title: string | undefined;
  answeredQuestions: number;
  acceptedQuestions: number;
  attemptsUsed: number;
  lastReviewAccepted: boolean;
  error: string | undefined;
};

type AssessmentSessionWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "QUESTIONS_READY" }
  | { type: "ANSWER_SUBMITTED" }
  | { type: "REVIEW_READY"; accepted: boolean }
  | { type: "NEXT_ATTEMPT" }
  | { type: "NEXT_QUESTION" }
  | { type: "FINISH" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: AssessmentSessionWorkflowContext = {
  title: undefined,
  answeredQuestions: 0,
  acceptedQuestions: 0,
  attemptsUsed: 0,
  lastReviewAccepted: false,
  error: undefined,
};

export const assessmentSessionWorkflowMachine = createMachine({
  id: "assessmentSessionWorkflow",
  types: {} as {
    context: AssessmentSessionWorkflowContext;
    events: AssessmentSessionWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingQuestions",
      actions: assign(({ event }) => ({
        title: event.title,
        answeredQuestions: 0,
        acceptedQuestions: 0,
        attemptsUsed: 0,
        lastReviewAccepted: false,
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
        ANSWER_SUBMITTED: {
          target: "reviewingAnswer",
          actions: assign(({ context }) => ({
            attemptsUsed: context.attemptsUsed + 1,
          })),
        },
        BACK: "backedOut",
      },
    },
    reviewingAnswer: {
      on: {
        REVIEW_READY: {
          target: "showingFeedback",
          actions: assign(({ event }) => ({
            lastReviewAccepted: event.accepted,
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
        NEXT_ATTEMPT: "askingQuestion",
        NEXT_QUESTION: {
          target: "askingQuestion",
          actions: assign(({ context }) => ({
            answeredQuestions: context.answeredQuestions + 1,
            acceptedQuestions:
              context.acceptedQuestions + (context.lastReviewAccepted ? 1 : 0),
            lastReviewAccepted: false,
          })),
        },
        FINISH: {
          target: "completed",
          actions: assign(({ context }) => ({
            answeredQuestions: context.answeredQuestions + 1,
            acceptedQuestions:
              context.acceptedQuestions + (context.lastReviewAccepted ? 1 : 0),
            lastReviewAccepted: false,
          })),
        },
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
