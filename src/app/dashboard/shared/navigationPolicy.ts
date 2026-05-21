import type { DashboardPromptOptions } from "@/app/dashboard/types";
import type { ConfirmActionOptions } from "@/app/types/demo";

export const DASHBOARD_QUIT_KEYS = ["escape"] as const;
export const DASHBOARD_BACK_KEYS = ["backspace"] as const;
export const DASHBOARD_PROMPT_BACK_KEYS = ["C-b"] as const;

export const DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION = {
  message:
    "Leave the playground now? Your current navigation state will be closed.",
  confirmLabel: "Yes",
  cancelLabel: "No",
} as const satisfies ConfirmActionOptions;

export type DashboardResultsFooterHint = "default" | "paged";

type DashboardFooterHintOptions =
  | {
      kind: "confirm";
      width?: number;
    }
  | {
      kind: "menu";
      width?: number;
      canBack: boolean;
      canScrollLog: boolean;
      canScrollDetails: boolean;
    }
  | {
      kind: "prompt";
      width?: number;
      multiline: boolean;
      canScrollRead: boolean;
      canScrollDetails: boolean;
      canScrollLog: boolean;
    }
  | {
      kind: "assistantPrompt";
      width?: number;
      canScrollRead: boolean;
      canScrollDetails: boolean;
      canScrollLog: boolean;
    }
  | {
      kind: "lesson";
      width?: number;
      canScrollRead: boolean;
      canScrollDetails: boolean;
      canScrollLog: boolean;
    }
  | {
      kind: "results";
      width?: number;
      canScrollRead: boolean;
      canScrollDetails: boolean;
      canScrollLog: boolean;
      canScrollTable: boolean;
    }
  | {
      kind: "benchmarkNext";
      width?: number;
      canScrollRead: boolean;
      canScrollDetails: boolean;
      canScrollLog: boolean;
    };

const DASHBOARD_FOOTER_SEPARATOR = " | ";
const DASHBOARD_FOOTER_MIN_SEGMENT_WIDTH = 18;

export class PlaygroundExitSignal extends Error {
  constructor() {
    super("Playground exit requested.");
    this.name = "PlaygroundExitSignal";
  }
}

export const isPlaygroundExitSignal = (
  error: unknown,
): error is PlaygroundExitSignal => {
  return (
    error instanceof PlaygroundExitSignal ||
    (error instanceof Error && error.name === "PlaygroundExitSignal")
  );
};

export const createPlaygroundExitSignal = (): PlaygroundExitSignal => {
  return new PlaygroundExitSignal();
};

export const buildDefaultPromptHint = (multiline: boolean): string => {
  if (multiline) {
    return "Enter submit · Shift+Enter newline · Backspace delete · Ctrl-B back · Esc quit";
  }

  return "Enter submit · Backspace delete · Ctrl-B back · Esc quit";
};

export const promptUsesReadScroll = (
  promptOptions?: DashboardPromptOptions,
): boolean => {
  return promptOptions?.scrollMainTextWithArrows === true;
};

const truncateFooterSegment = (value: string, width: number): string => {
  if (value.length <= width) {
    return value;
  }

  if (width <= 3) {
    return value.slice(0, Math.max(width, 0));
  }

  return `${value.slice(0, width - 3).trimEnd()}...`;
};

const renderFooterSegments = (segments: string[], width?: number): string => {
  const joined = segments.join(" · ");

  if (width === undefined || width <= 0) {
    return joined;
  }

  const separatorWidth = DASHBOARD_FOOTER_SEPARATOR.length;
  const totalSeparatorWidth = separatorWidth * Math.max(segments.length - 1, 0);
  const minimumWidth =
    segments.length * DASHBOARD_FOOTER_MIN_SEGMENT_WIDTH + totalSeparatorWidth;

  if (width < minimumWidth) {
    return joined.length >= width
      ? joined.slice(0, width)
      : joined.padEnd(width, " ");
  }

  const availableWidth = width - totalSeparatorWidth;
  const baseWidth = Math.floor(availableWidth / segments.length);
  const remainder = availableWidth % segments.length;

  return segments
    .map((segment, index) => {
      const segmentWidth = baseWidth + (index < remainder ? 1 : 0);
      return truncateFooterSegment(segment, segmentWidth).padEnd(
        segmentWidth,
        " ",
      );
    })
    .join(DASHBOARD_FOOTER_SEPARATOR);
};

const buildFooterSegments = (options: DashboardFooterHintOptions): string[] => {
  switch (options.kind) {
    case "confirm":
      return ["←/→ choose", "Enter select", "Esc cancel"];
    case "menu": {
      const segments = ["↑/↓ move", "Enter open", "1-9 jump"];

      if (options.canScrollDetails) {
        segments.push("+/- details");
      }

      if (options.canBack) {
        segments.push("Backspace back");
      }

      segments.push("Esc quit");

      if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
    case "prompt": {
      const segments = ["Enter submit"];

      if (options.multiline) {
        segments.push("Shift+Enter newline");
      }

      segments.push("Backspace delete", "Ctrl-B back", "Esc quit");

      if (options.canScrollRead) {
        segments.push("↑/↓ read");
      }

      if (options.canScrollDetails) {
        segments.push("←/→ details");
      } else if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
    case "assistantPrompt": {
      const segments = [
        "Enter ask",
        "Empty continue",
        "Backspace delete",
        "Ctrl-B back",
        "Esc quit",
      ];

      if (options.canScrollRead) {
        segments.push("↑/↓ read");
      }

      if (options.canScrollDetails) {
        segments.push("←/→ details");
      } else if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
    case "lesson": {
      const segments = ["Enter continue", "Backspace back", "Esc quit"];

      if (options.canScrollRead) {
        segments.push("↑/↓ read");
      }

      if (options.canScrollDetails) {
        segments.push("←/→ details");
      } else if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
    case "results": {
      const segments = ["Enter continue", "Backspace back", "Esc quit"];

      if (options.canScrollTable) {
        segments.push("←/→ samples");
      }

      if (options.canScrollRead) {
        segments.push("↑/↓ read");
      }

      if (options.canScrollDetails) {
        segments.push("←/→ details");
      } else if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
    case "benchmarkNext": {
      const segments = ["R rerun", "Backspace back", "Esc quit"];

      if (options.canScrollRead) {
        segments.push("↑/↓ read");
      }

      if (options.canScrollDetails) {
        segments.push("←/→ details");
      } else if (options.canScrollLog) {
        segments.push("←/→ log");
      }

      return segments;
    }
  }
};

export const buildDashboardFooterHint = (
  options: DashboardFooterHintOptions,
): string => {
  return renderFooterSegments(buildFooterSegments(options), options.width);
};

export const navigationPolicy = {
  assessment: {
    allowBack: true,
    allowForward: true,
  },
  challenge: {
    allowBack: false,
    allowForward: true,
  },
};
