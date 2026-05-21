import { assign, createMachine } from "xstate";

type TraceModeWorkflowContext = {
  title: string | undefined;
  stepCount: number;
  error: string | undefined;
};

type TraceModeWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "TRACE_READY" }
  | { type: "STEP" }
  | { type: "PLAY_TO_END" }
  | { type: "CONTINUE" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: TraceModeWorkflowContext = {
  title: undefined,
  stepCount: 0,
  error: undefined,
};

export const traceModeWorkflowMachine = createMachine({
  id: "traceModeWorkflow",
  types: {} as {
    context: TraceModeWorkflowContext;
    events: TraceModeWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".loadingTrace",
      actions: assign(({ event }) => ({
        title: event.title,
        stepCount: 0,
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
    loadingTrace: {
      on: {
        TRACE_READY: "stepping",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    stepping: {
      on: {
        STEP: {
          actions: assign(({ context }) => ({
            stepCount: context.stepCount + 1,
          })),
        },
        PLAY_TO_END: "completed",
        CONTINUE: "completed",
        BACK: "backedOut",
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
        RETRY: "loadingTrace",
      },
    },
  },
});
