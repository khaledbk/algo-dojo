import { assign, createMachine } from "xstate";

type MenuWorkflowContext = {
  title: string | undefined;
  itemCount: number;
  selectedIndex: number;
};

type MenuWorkflowEvent =
  | { type: "OPEN"; title: string; itemCount: number; selectedIndex?: number }
  | { type: "MOVE"; delta: number }
  | { type: "SET_INDEX"; index: number }
  | { type: "SUBMIT" }
  | { type: "RESOLVE" }
  | { type: "BACK" }
  | { type: "EXIT" }
  | { type: "RESET" };

const initialContext: MenuWorkflowContext = {
  title: undefined,
  itemCount: 0,
  selectedIndex: 0,
};

const clampSelection = (index: number, itemCount: number): number => {
  if (itemCount <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(index, itemCount - 1));
};

const wrapSelection = (
  selectedIndex: number,
  delta: number,
  itemCount: number,
): number => {
  if (itemCount <= 0) {
    return 0;
  }

  return (selectedIndex + delta + itemCount) % itemCount;
};

export const menuWorkflowMachine = createMachine({
  id: "menuWorkflow",
  types: {} as {
    context: MenuWorkflowContext;
    events: MenuWorkflowEvent;
  },
  context: initialContext,
  initial: "closed",
  on: {
    OPEN: {
      target: ".navigating",
      actions: assign(({ event }) => ({
        title: event.title,
        itemCount: event.itemCount,
        selectedIndex: clampSelection(
          event.selectedIndex ?? 0,
          event.itemCount,
        ),
      })),
    },
    RESET: {
      target: ".closed",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    closed: {},
    navigating: {
      on: {
        MOVE: {
          actions: assign(({ context, event }) => ({
            selectedIndex: wrapSelection(
              context.selectedIndex,
              event.delta,
              context.itemCount,
            ),
          })),
        },
        SET_INDEX: {
          actions: assign(({ context, event }) => ({
            selectedIndex: clampSelection(event.index, context.itemCount),
          })),
        },
        SUBMIT: "resolving",
        BACK: "backedOut",
        EXIT: "exited",
      },
    },
    resolving: {
      on: {
        RESOLVE: "completed",
      },
    },
    completed: {},
    backedOut: {},
    exited: {},
  },
});
