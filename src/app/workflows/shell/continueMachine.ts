import { assign, createMachine } from "xstate";

type ContinueWorkflowContext = {
  readyAt: number;
};

type ContinueWorkflowEvent =
  | { type: "ARM"; readyAt?: number }
  | { type: "CONTINUE" }
  | { type: "RESET" };

const initialContext: ContinueWorkflowContext = {
  readyAt: 0,
};

export const continueWorkflowMachine = createMachine({
  id: "continueWorkflow",
  types: {} as {
    context: ContinueWorkflowContext;
    events: ContinueWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    ARM: {
      target: ".waiting",
      actions: assign(({ event }) => ({
        readyAt: event.readyAt ?? Date.now(),
      })),
    },
    RESET: {
      target: ".idle",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    idle: {},
    waiting: {
      on: {
        CONTINUE: "completed",
      },
    },
    completed: {},
  },
});
