import { assign, createMachine } from "xstate";

type RootNavigationContext = {
  group: string | undefined;
  algorithmCategory: string | undefined;
  category: string | undefined;
  categorySkipped: boolean;
  topic: string | undefined;
  mode: string | undefined;
  autoLaunchMode: string | undefined;
  error: string | undefined;
};

type RootNavigationEvent =
  | { type: "BOOTSTRAP_COMPLETE" }
  | { type: "SELECT_GROUP"; group: string }
  | { type: "SELECT_ALGORITHM_CATEGORY"; category: string }
  | { type: "SELECT_CONTENT_CATEGORY"; category: string }
  | { type: "SKIP_CATEGORY" }
  | { type: "SELECT_TOPIC"; topic: string; autoLaunchMode?: string }
  | { type: "SELECT_MODE"; mode: string }
  | { type: "MODE_LAUNCHED" }
  | { type: "MODE_FINISHED" }
  | { type: "BACK" }
  | { type: "EXIT" }
  | { type: "FAIL"; reason: string }
  | { type: "RESET" };

const initialContext: RootNavigationContext = {
  group: undefined,
  algorithmCategory: undefined,
  category: undefined,
  categorySkipped: false,
  topic: undefined,
  mode: undefined,
  autoLaunchMode: undefined,
  error: undefined,
};

export const rootNavigationWorkflowMachine = createMachine({
  id: "rootNavigationWorkflow",
  types: {} as {
    context: RootNavigationContext;
    events: RootNavigationEvent;
  },
  context: initialContext,
  initial: "booting",
  states: {
    booting: {
      on: {
        BOOTSTRAP_COMPLETE: "groupPicker",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    groupPicker: {
      on: {
        SELECT_GROUP: [
          {
            guard: ({ event }) => event.group === "algorithms",
            target: "algorithmCategoryPicker",
            actions: assign(({ event }) => ({
              group: event.group,
              algorithmCategory: undefined,
              category: undefined,
              categorySkipped: false,
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
              error: undefined,
            })),
          },
          {
            target: "categoryPicker",
            actions: assign(({ event }) => ({
              group: event.group,
              algorithmCategory: undefined,
              category: undefined,
              categorySkipped: false,
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
              error: undefined,
            })),
          },
        ],
        EXIT: "exited",
      },
    },
    algorithmCategoryPicker: {
      on: {
        SELECT_ALGORITHM_CATEGORY: {
          target: "categoryPicker",
          actions: assign(({ event }) => ({
            algorithmCategory: event.category,
            category: undefined,
            categorySkipped: false,
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        BACK: {
          target: "groupPicker",
          actions: assign(() => ({
            group: undefined,
            algorithmCategory: undefined,
            category: undefined,
            categorySkipped: false,
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        EXIT: "exited",
      },
    },
    categoryPicker: {
      on: {
        SELECT_CONTENT_CATEGORY: {
          target: "topicPicker",
          actions: assign(({ event }) => ({
            category: event.category,
            categorySkipped: false,
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        SKIP_CATEGORY: {
          target: "topicPicker",
          actions: assign(() => ({
            category: undefined,
            categorySkipped: true,
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        BACK: [
          {
            guard: ({ context }) => context.group === "algorithms",
            target: "algorithmCategoryPicker",
            actions: assign(() => ({
              category: undefined,
              categorySkipped: false,
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
          {
            target: "groupPicker",
            actions: assign(() => ({
              group: undefined,
              category: undefined,
              categorySkipped: false,
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
        ],
        EXIT: "exited",
      },
    },
    topicPicker: {
      on: {
        SELECT_TOPIC: [
          {
            guard: ({ event }) => event.autoLaunchMode !== undefined,
            target: "launchingMode",
            actions: assign(({ event }) => ({
              topic: event.topic,
              mode: event.autoLaunchMode,
              autoLaunchMode: event.autoLaunchMode,
            })),
          },
          {
            target: "modePicker",
            actions: assign(({ event }) => ({
              topic: event.topic,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
        ],
        BACK: [
          {
            guard: ({ context }) => context.categorySkipped !== true,
            target: "categoryPicker",
            actions: assign(() => ({
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
          {
            guard: ({ context }) => {
              return (
                context.categorySkipped === true &&
                context.group === "algorithms"
              );
            },
            target: "algorithmCategoryPicker",
            actions: assign(() => ({
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
          {
            guard: ({ context }) => context.categorySkipped === true,
            target: "groupPicker",
            actions: assign(() => ({
              group: undefined,
              category: undefined,
              categorySkipped: false,
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
        ],
        EXIT: "exited",
      },
    },
    modePicker: {
      on: {
        SELECT_MODE: {
          target: "launchingMode",
          actions: assign(({ event }) => ({
            mode: event.mode,
            autoLaunchMode: undefined,
          })),
        },
        BACK: {
          target: "topicPicker",
          actions: assign(() => ({
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        EXIT: "exited",
      },
    },
    launchingMode: {
      on: {
        MODE_LAUNCHED: "runningMode",
        BACK: {
          target: "topicPicker",
          actions: assign(() => ({
            topic: undefined,
            mode: undefined,
            autoLaunchMode: undefined,
          })),
        },
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    runningMode: {
      on: {
        MODE_FINISHED: [
          {
            guard: ({ context }) => context.autoLaunchMode !== undefined,
            target: "topicPicker",
            actions: assign(() => ({
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
          {
            target: "modePicker",
            actions: assign(() => ({
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
        ],
        BACK: [
          {
            guard: ({ context }) => context.autoLaunchMode !== undefined,
            target: "topicPicker",
            actions: assign(() => ({
              topic: undefined,
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
          {
            target: "modePicker",
            actions: assign(() => ({
              mode: undefined,
              autoLaunchMode: undefined,
            })),
          },
        ],
        EXIT: "exited",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    exited: {
      on: {
        RESET: {
          target: "booting",
          actions: assign(() => ({ ...initialContext })),
        },
      },
    },
    failed: {
      on: {
        RESET: {
          target: "booting",
          actions: assign(() => ({ ...initialContext })),
        },
      },
    },
  },
});
