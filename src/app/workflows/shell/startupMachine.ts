import { assign, createMachine } from "xstate";

type StartupWorkflowContext = {
  error: string | undefined;
};

type StartupWorkflowEvent =
  | { type: "CATALOG_INDEXED" }
  | { type: "CONTENT_LOADED" }
  | { type: "CHALLENGES_LOADED" }
  | { type: "SCOREBOARD_READY" }
  | { type: "AI_PREFLIGHT_READY" }
  | { type: "STARTUP_COMPLETE" }
  | { type: "FAIL"; reason: string }
  | { type: "RETRY" };

const initialContext: StartupWorkflowContext = {
  error: undefined,
};

export const startupWorkflowMachine = createMachine({
  id: "startupWorkflow",
  types: {} as {
    context: StartupWorkflowContext;
    events: StartupWorkflowEvent;
  },
  context: initialContext,
  initial: "booting",
  states: {
    booting: {
      on: {
        CATALOG_INDEXED: "catalogIndexed",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    catalogIndexed: {
      on: {
        CONTENT_LOADED: "contentLoaded",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    contentLoaded: {
      on: {
        CHALLENGES_LOADED: "challengesLoaded",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    challengesLoaded: {
      on: {
        SCOREBOARD_READY: "scoreboardReady",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    scoreboardReady: {
      on: {
        AI_PREFLIGHT_READY: "aiReady",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    aiReady: {
      on: {
        STARTUP_COMPLETE: "ready",
        FAIL: {
          target: "failed",
          actions: assign(({ event }) => ({ error: event.reason })),
        },
      },
    },
    ready: {},
    failed: {
      on: {
        RETRY: {
          target: "booting",
          actions: assign(() => ({ ...initialContext })),
        },
      },
    },
  },
});
