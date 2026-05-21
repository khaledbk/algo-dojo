import { assign, createMachine } from "xstate";

type ScoreboardSessionWorkflowContext = {
  title: string | undefined;
  error: string | undefined;
};

type ScoreboardSessionWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "ENTRY_READY" }
  | { type: "OPEN_ASSISTANT" }
  | { type: "ASSISTANT_DONE" }
  | { type: "CONTINUE" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: ScoreboardSessionWorkflowContext = {
  title: undefined,
  error: undefined,
};

export const scoreboardSessionWorkflowMachine = createMachine({
  id: "scoreboardSessionWorkflow",
  types: {} as {
    context: ScoreboardSessionWorkflowContext;
    events: ScoreboardSessionWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingEntry",
      actions: assign(({ event }) => ({
        title: event.title,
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
    loadingEntry: {
      on: {
        ENTRY_READY: "presentingEntry",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    presentingEntry: {
      on: {
        OPEN_ASSISTANT: "assistantSession",
        CONTINUE: "completed",
        BACK: "backedOut",
      },
    },
    assistantSession: {
      on: {
        ASSISTANT_DONE: "completed",
        BACK: "completed",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    completed: {},
    backedOut: {},
    failed: {
      on: {
        RETRY: "loadingEntry",
      },
    },
  },
});
