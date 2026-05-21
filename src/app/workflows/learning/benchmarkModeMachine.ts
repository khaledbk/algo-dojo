import { assign, createMachine } from "xstate";

type BenchmarkModeWorkflowContext = {
  title: string | undefined;
  reruns: number;
  error: string | undefined;
};

type BenchmarkModeWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "SCENARIO_SELECTED" }
  | { type: "INPUT_CONFIRMED" }
  | { type: "BENCHMARK_COMPLETED" }
  | { type: "OPEN_ASSISTANT" }
  | { type: "ASSISTANT_DONE" }
  | { type: "OPEN_NEXT_STEP" }
  | { type: "RERUN" }
  | { type: "CONTINUE" }
  | { type: "BACK" }
  | { type: "EXIT" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: BenchmarkModeWorkflowContext = {
  title: undefined,
  reruns: 0,
  error: undefined,
};

export const benchmarkModeWorkflowMachine = createMachine({
  id: "benchmarkModeWorkflow",
  types: {} as {
    context: BenchmarkModeWorkflowContext;
    events: BenchmarkModeWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".selectingScenario",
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
    selectingScenario: {
      on: {
        SCENARIO_SELECTED: "collectingInputSize",
        BACK: "backedOut",
      },
    },
    collectingInputSize: {
      on: {
        INPUT_CONFIRMED: "runningBenchmark",
        BACK: "backedOut",
      },
    },
    runningBenchmark: {
      on: {
        BENCHMARK_COMPLETED: "presentingResults",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    presentingResults: {
      on: {
        OPEN_ASSISTANT: "assistantSession",
        OPEN_NEXT_STEP: "awaitingNextStep",
        CONTINUE: "completed",
        BACK: "backedOut",
      },
    },
    assistantSession: {
      on: {
        ASSISTANT_DONE: "awaitingNextStep",
        BACK: "awaitingNextStep",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    awaitingNextStep: {
      on: {
        RERUN: {
          target: "collectingInputSize",
          actions: assign(({ context }) => ({
            reruns: context.reruns + 1,
          })),
        },
        CONTINUE: "completed",
        BACK: "backedOut",
        EXIT: "exited",
      },
    },
    completed: {},
    backedOut: {},
    exited: {},
    failed: {
      on: {
        RETRY: "selectingScenario",
      },
    },
  },
});
