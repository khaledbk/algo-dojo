import { assign, createMachine } from "xstate";

type ExamSessionWorkflowContext = {
  title: string | undefined;
  completedItems: number;
  error: string | undefined;
};

type ExamSessionWorkflowEvent =
  | { type: "START"; title: string }
  | { type: "PRESET_SELECTED" }
  | { type: "EXAM_READY" }
  | { type: "ITEM_COMPLETED" }
  | { type: "NEXT_ITEM" }
  | { type: "FINISH" }
  | { type: "BACK" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" }
  | { type: "RESET" };

const initialContext: ExamSessionWorkflowContext = {
  title: undefined,
  completedItems: 0,
  error: undefined,
};

export const examSessionWorkflowMachine = createMachine({
  id: "examSessionWorkflow",
  types: {} as {
    context: ExamSessionWorkflowContext;
    events: ExamSessionWorkflowEvent;
  },
  context: initialContext,
  initial: "idle",
  on: {
    START: {
      target: ".selectingPreset",
      actions: assign(({ event }) => ({
        title: event.title,
        completedItems: 0,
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
    selectingPreset: {
      on: {
        PRESET_SELECTED: "buildingExam",
        BACK: "backedOut",
      },
    },
    buildingExam: {
      on: {
        EXAM_READY: "runningItem",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    runningItem: {
      on: {
        ITEM_COMPLETED: {
          target: "reviewingProgress",
          actions: assign(({ context }) => ({
            completedItems: context.completedItems + 1,
          })),
        },
        BACK: "backedOut",
      },
    },
    reviewingProgress: {
      on: {
        NEXT_ITEM: "runningItem",
        FINISH: "completed",
        BACK: "backedOut",
      },
    },
    completed: {},
    backedOut: {},
    failed: {
      on: {
        RETRY: "selectingPreset",
      },
    },
  },
});
