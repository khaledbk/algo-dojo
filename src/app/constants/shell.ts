import type { TranscriptSpeed } from "@/app/types/demo";

export const DEFAULT_TRANSCRIPT_SPEED: TranscriptSpeed = "slow";

export const SHELL_COPY = {
  appTitle: "Algorythmics",
  categoryMenuTitle: "Choose what to run",
  categoryMenuExitLabel: "Exit playground",
  categoryMenuHeaderNotes: [
    "Pick a category to drill in.",
    "Each section previews its layout before you launch a demo.",
  ],
  demoMenuBackLabel: "Back to categories",
  demoMenuExitLabel: "Exit playground",
  demoItemDetails: "Press Enter to launch this demo.",
  demoLaunchPrefix: "Launching ",
  demoFailurePrefix: "Demo failed: ",
  postDemoPromptPrefix: "What next after ",
  postDemoPromptSuffix: "?",
  postDemoBackLabel: "Back to demo list",
  postDemoBackDetails: "Return to the demos in this category.",
  postDemoExitLabel: "Exit playground",
  postDemoExitDetails: "Close Algorythmics.",
  postDemoRerunDetails: "Repeat the same demo and choose fresh inputs.",
  benchmarkNextHint:
    "Transcript stays pinned. Press r to rerun, b to return to the demo list, or q to quit.",
  navigationHint: "Use ↑/↓ + Enter to navigate · q to quit · b to go back",
  selectorSubtitle:
    "Use arrows, j/k, an answer number, or a typed key. Enter confirms the current option.",
  selectorDefaultSubtitle:
    "Arrow keys move. Type a number or shortcut and press Enter. q exits, b goes back.",
  selectorDefaultDetails: [
    "Press Enter to open this item.",
    "Use arrow keys or j/k to move.",
  ],
  selectorDefaultFooter: "type a menu number, option key, or label fragment",
  promptBackLabel: "Quit this question",
  promptHint: "Enter submit · Backspace delete · Ctrl-B back · Esc quit",
  promptSelectionDetail: "Press Enter to confirm this option.",
  promptInvalidChoice: "Invalid choice. Enter a listed number or b.",
} as const;

export const SELECTOR_INTERNAL_VALUES = {
  back: "__back",
  exit: "__exit",
} as const;

export const SELECTOR_LIST_KEYS = [
  "up",
  "down",
  "pageup",
  "pagedown",
  "home",
  "end",
];
