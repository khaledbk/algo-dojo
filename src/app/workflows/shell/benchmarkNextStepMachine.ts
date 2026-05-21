import { createMachine } from "xstate";

type BenchmarkNextStepWorkflowEvent =
  | { type: "OPEN" }
  | { type: "CHOOSE_RERUN" }
  | { type: "CHOOSE_BACK" }
  | { type: "CHOOSE_EXIT" }
  | { type: "RESET" };

export const benchmarkNextStepWorkflowMachine = createMachine({
  id: "benchmarkNextStepWorkflow",
  types: {} as {
    events: BenchmarkNextStepWorkflowEvent;
  },
  initial: "idle",
  on: {
    OPEN: ".waiting",
    RESET: ".idle",
  },
  states: {
    idle: {},
    waiting: {
      on: {
        CHOOSE_RERUN: "rerun",
        CHOOSE_BACK: "backedOut",
        CHOOSE_EXIT: "exited",
      },
    },
    rerun: {},
    backedOut: {},
    exited: {},
  },
});
