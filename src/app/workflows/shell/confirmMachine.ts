import { assign, createMachine } from "xstate";

type ConfirmWorkflowContext = {
  message: string | undefined;
  confirmLabel: string;
  cancelLabel: string;
  selectedIndex: number;
};

type ConfirmWorkflowEvent =
  | {
      type: "OPEN";
      message: string;
      confirmLabel?: string;
      cancelLabel?: string;
    }
  | { type: "SELECT_PREVIOUS" }
  | { type: "SELECT_NEXT" }
  | { type: "SUBMIT" }
  | { type: "CANCEL" }
  | { type: "RESET" };

const initialContext: ConfirmWorkflowContext = {
  message: undefined,
  confirmLabel: "Yes",
  cancelLabel: "No",
  selectedIndex: 0,
};

export const confirmWorkflowMachine = createMachine({
  id: "confirmWorkflow",
  types: {} as {
    context: ConfirmWorkflowContext;
    events: ConfirmWorkflowEvent;
  },
  context: initialContext,
  initial: "closed",
  on: {
    OPEN: {
      target: ".choosing",
      actions: assign(({ event }) => ({
        message: event.message,
        confirmLabel: event.confirmLabel ?? "Yes",
        cancelLabel: event.cancelLabel ?? "No",
        selectedIndex: 0,
      })),
    },
    RESET: {
      target: ".closed",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    closed: {},
    choosing: {
      on: {
        SELECT_PREVIOUS: {
          actions: assign(() => ({ selectedIndex: 0 })),
        },
        SELECT_NEXT: {
          actions: assign(() => ({ selectedIndex: 1 })),
        },
        SUBMIT: [
          {
            guard: ({ context }) => context.selectedIndex === 1,
            target: "confirmed",
          },
          {
            target: "cancelled",
          },
        ],
        CANCEL: "cancelled",
      },
    },
    confirmed: {},
    cancelled: {},
  },
});
