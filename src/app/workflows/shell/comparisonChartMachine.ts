import { assign, createMachine } from "xstate";

type ComparisonChartWorkflowContext = {
  title: string | undefined;
  tableOffset: number;
};

type ComparisonChartWorkflowEvent =
  | { type: "SHOW"; title: string }
  | { type: "SCROLL_TABLE"; delta: number; maxOffset: number }
  | { type: "CLOSE" }
  | { type: "RESET" };

const initialContext: ComparisonChartWorkflowContext = {
  title: undefined,
  tableOffset: 0,
};

export const comparisonChartWorkflowMachine = createMachine({
  id: "comparisonChartWorkflow",
  types: {} as {
    context: ComparisonChartWorkflowContext;
    events: ComparisonChartWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    SHOW: {
      target: ".visible",
      actions: assign(({ event }) => ({
        title: event.title,
        tableOffset: 0,
      })),
    },
    RESET: {
      target: ".idle",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    idle: {},
    visible: {
      on: {
        SCROLL_TABLE: {
          actions: assign(({ context, event }) => ({
            tableOffset: Math.max(
              0,
              Math.min(context.tableOffset + event.delta, event.maxOffset),
            ),
          })),
        },
        CLOSE: "dismissed",
      },
    },
    dismissed: {},
  },
});
