import { assign, createMachine } from "xstate";

type ReadModeWorkflowContext = {
  title: string | undefined;
  error: string | undefined;
};

type ReadModeWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "LESSON_READY" }
  | { type: "CONTINUE" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: ReadModeWorkflowContext = {
  title: undefined,
  error: undefined,
};

export const readModeWorkflowMachine = createMachine({
  id: "readModeWorkflow",
  types: {} as {
    context: ReadModeWorkflowContext;
    events: ReadModeWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingLesson",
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
    loadingLesson: {
      on: {
        LESSON_READY: "waitingForContinue",
        BACK: "backedOut",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    waitingForContinue: {
      on: {
        CONTINUE: "completed",
        BACK: "backedOut",
      },
    },
    completed: {},
    backedOut: {},
    failed: {
      on: {
        RETRY: "loadingLesson",
      },
    },
  },
});
