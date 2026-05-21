import { assign, createMachine } from "xstate";

type RunModeWorkflowContext = {
  title: string | undefined;
  reruns: number;
  error: string | undefined;
};

type RunModeWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "LESSON_READY" }
  | { type: "INPUT_CONFIRMED" }
  | { type: "RUN_COMPLETED" }
  | { type: "OPEN_ASSISTANT" }
  | { type: "ASSISTANT_DONE" }
  | { type: "CONTINUE" }
  | { type: "RERUN" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: RunModeWorkflowContext = {
  title: undefined,
  reruns: 0,
  error: undefined,
};

export const runModeWorkflowMachine = createMachine({
  id: "runModeWorkflow",
  types: {} as {
    context: RunModeWorkflowContext;
    events: RunModeWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingLesson",
      actions: assign(({ event }) => ({
        title: event.title,
        reruns: 0,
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
        LESSON_READY: "collectingInput",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    collectingInput: {
      on: {
        INPUT_CONFIRMED: "executingRun",
        BACK: "backedOut",
      },
    },
    executingRun: {
      on: {
        RUN_COMPLETED: "reviewingOutput",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    reviewingOutput: {
      on: {
        OPEN_ASSISTANT: "assistantSession",
        CONTINUE: "completed",
        RERUN: {
          target: "collectingInput",
          actions: assign(({ context }) => ({
            reruns: context.reruns + 1,
          })),
        },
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
        RETRY: "loadingLesson",
      },
    },
  },
});
