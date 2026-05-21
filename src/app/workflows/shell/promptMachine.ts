import { assign, createMachine } from "xstate";

type PromptWorkflowContext = {
  prompt: string | undefined;
  value: string;
  submittedValue: string | undefined;
};

type PromptWorkflowEvent =
  | { type: "OPEN"; prompt: string; value?: string }
  | { type: "TYPE"; text: string }
  | { type: "REPLACE"; value: string }
  | { type: "TRIM" }
  | { type: "SUBMIT" }
  | { type: "COMPLETE" }
  | { type: "BACK" }
  | { type: "RESET" };

const initialContext: PromptWorkflowContext = {
  prompt: undefined,
  value: "",
  submittedValue: undefined,
};

export const promptWorkflowMachine = createMachine({
  id: "promptWorkflow",
  types: {} as {
    context: PromptWorkflowContext;
    events: PromptWorkflowEvent;
  },
  context: initialContext,
  initial: "closed",
  on: {
    OPEN: {
      target: ".editing",
      actions: assign(({ event }) => ({
        prompt: event.prompt,
        value: event.value ?? "",
        submittedValue: undefined,
      })),
    },
    RESET: {
      target: ".closed",
      actions: assign(() => ({ ...initialContext })),
    },
  },
  states: {
    closed: {},
    editing: {
      on: {
        TYPE: {
          actions: assign(({ context, event }) => ({
            value: `${context.value}${event.text}`,
          })),
        },
        REPLACE: {
          actions: assign(({ event }) => ({
            value: event.value,
          })),
        },
        TRIM: {
          actions: assign(({ context }) => ({
            value: context.value.slice(0, -1),
          })),
        },
        SUBMIT: {
          target: "submitting",
          actions: assign(({ context }) => ({
            submittedValue: context.value,
          })),
        },
        BACK: "backedOut",
      },
    },
    submitting: {
      on: {
        COMPLETE: "completed",
        BACK: "backedOut",
      },
    },
    completed: {},
    backedOut: {},
  },
});
