import { assign, createMachine } from "xstate";

type ChallengeSessionWorkflowContext = {
  title: string | undefined;
  reviewMode: "ai" | "fallback" | undefined;
  error: string | undefined;
};

type ChallengeSessionWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "PROMPT_READY" }
  | { type: "SOLUTION_SUBMITTED" }
  | { type: "REVIEW_READY"; reviewMode: "ai" | "fallback" }
  | { type: "CONTINUE" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: ChallengeSessionWorkflowContext = {
  title: undefined,
  reviewMode: undefined,
  error: undefined,
};

export const challengeSessionWorkflowMachine = createMachine({
  id: "challengeSessionWorkflow",
  types: {} as {
    context: ChallengeSessionWorkflowContext;
    events: ChallengeSessionWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingPrompt",
      actions: assign(({ event }) => ({
        title: event.title,
        reviewMode: undefined,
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
    loadingPrompt: {
      on: {
        PROMPT_READY: "collectingSolution",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    collectingSolution: {
      on: {
        SOLUTION_SUBMITTED: "reviewingSolution",
        BACK: "backedOut",
      },
    },
    reviewingSolution: {
      on: {
        REVIEW_READY: {
          target: "showingResult",
          actions: assign(({ event }) => ({
            reviewMode: event.reviewMode,
          })),
        },
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    showingResult: {
      on: {
        CONTINUE: "completed",
        BACK: "backedOut",
      },
    },
    completed: {},
    backedOut: {},
    failed: {
      on: {
        RETRY: "loadingPrompt",
      },
    },
  },
});
