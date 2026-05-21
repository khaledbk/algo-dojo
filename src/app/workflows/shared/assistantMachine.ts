import { assign, createMachine } from "xstate";

export type AssistantWorkflowContext = {
  turnCount: number;
  lastQuestion: string | undefined;
  blockedReason: string | undefined;
  error: string | undefined;
};

export type AssistantWorkflowEvent =
  | { type: "START" }
  | { type: "QUESTION_RECEIVED"; question: string }
  | { type: "QUESTION_ACCEPTED" }
  | { type: "QUESTION_REJECTED"; reason: string }
  | { type: "PREFLIGHT_READY" }
  | { type: "PREFLIGHT_BLOCKED"; reason: string }
  | { type: "ANSWER_COMPLETED" }
  | { type: "ASK_ANOTHER" }
  | { type: "EXIT" }
  | { type: "FAIL"; reason: string }
  | { type: "RESET" };

const initialContext: AssistantWorkflowContext = {
  turnCount: 0,
  lastQuestion: undefined,
  blockedReason: undefined,
  error: undefined,
};

export const createAssistantWorkflowMachine = (id: string) => {
  return createMachine({
    id,
    types: {} as {
      context: AssistantWorkflowContext;
      events: AssistantWorkflowEvent;
    },
    context: initialContext,
    initial: "idle",
    on: {
      RESET: {
        target: ".idle",
        actions: assign(() => ({ ...initialContext })),
      },
    },
    states: {
      idle: {
        on: {
          START: {
            target: "awaitingQuestion",
            actions: assign(() => ({ ...initialContext })),
          },
        },
      },
      awaitingQuestion: {
        on: {
          QUESTION_RECEIVED: {
            target: "validatingQuestion",
            actions: assign(({ event }) => ({
              blockedReason: undefined,
              error: undefined,
              lastQuestion: event.question.trim(),
            })),
          },
          EXIT: "finished",
        },
      },
      validatingQuestion: {
        on: {
          QUESTION_ACCEPTED: "checkingAvailability",
          QUESTION_REJECTED: {
            target: "awaitingQuestion",
            actions: assign(({ event }) => ({
              error: event.reason,
            })),
          },
          FAIL: {
            target: "failed",
            actions: assign(({ event }) => ({
              error: event.reason,
            })),
          },
        },
      },
      checkingAvailability: {
        on: {
          PREFLIGHT_READY: "streamingAnswer",
          PREFLIGHT_BLOCKED: {
            target: "unavailable",
            actions: assign(({ event }) => ({
              blockedReason: event.reason,
            })),
          },
          FAIL: {
            target: "failed",
            actions: assign(({ event }) => ({
              error: event.reason,
            })),
          },
        },
      },
      unavailable: {
        on: {
          ASK_ANOTHER: "awaitingQuestion",
          EXIT: "finished",
        },
      },
      streamingAnswer: {
        on: {
          ANSWER_COMPLETED: {
            target: "completedTurn",
            actions: assign(({ context }) => ({
              turnCount: context.turnCount + 1,
            })),
          },
          FAIL: {
            target: "failed",
            actions: assign(({ event }) => ({
              error: event.reason,
            })),
          },
        },
      },
      completedTurn: {
        on: {
          ASK_ANOTHER: "awaitingQuestion",
          EXIT: "finished",
        },
      },
      failed: {
        on: {
          ASK_ANOTHER: "awaitingQuestion",
          EXIT: "finished",
        },
      },
      finished: {},
    },
  });
};
