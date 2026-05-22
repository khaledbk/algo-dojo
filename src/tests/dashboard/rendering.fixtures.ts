import type {
  ConfirmState,
  DashboardState,
  MenuState,
  PromptState,
} from "@/app/dashboard/ink/store";
import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";

export const ANSI_TRUECOLOR_FOREGROUND_PATTERN = new RegExp(
  String.raw`\u001b\[[0-9;]*38;2;\d+;\d+;\d+m`,
);
export const ANSI_TRUECOLOR_BACKGROUND_PATTERN = new RegExp(
  String.raw`\u001b\[[0-9;]*48;2;\d+;\d+;\d+m`,
);

export const buildSystemSnapshot = (): DashboardSystemSnapshot => {
  return {
    updatedAt: 0,
    cpu: { label: "CPU", percent: 10, detail: "10%" },
    ram: { label: "RAM", percent: 20, detail: "4 GB / 18 GB" },
    gpu: { label: "GPU", percent: null, detail: "host n/a" },
    disk: { label: "Disk", percent: 30, detail: "40 GB free" },
    ai: {
      enabled: true,
      provider: "ollama",
      model: "gemma3:27b",
      baseURL: "http://127.0.0.1:11434/api",
      reachable: true,
      loaded: true,
      modelAvailable: true,
      loadedCount: 1,
      latencyMs: 42,
      gpuMemoryBytes: null,
      detail: "ready",
    },
  };
};

export const buildBaseState = (): DashboardState => {
  return {
    baseMode: "lesson",
    breadcrumb: ["Playground", "Algorithms", "Run"],
    activeLearningMode: undefined,
    lessonTitle: "Run · Example",
    lessonRenderer: "prose",
    lessonLines: ["Prompt is visible in the main pane."],
    lessonScroll: 0,
    menuDetailsScroll: 0,
    sidePaneScroll: 0,
    logLines: [],
    logScroll: 0,
    sideMetrics: null,
    auxiliaryPanel: null,
    systemSnapshot: buildSystemSnapshot(),
    mirrorConsoleToLesson: false,
    session: {
      active: false,
      title: undefined,
      preview: undefined,
      chart: null,
    },
    interaction: null,
    confirm: null,
  };
};

export const buildPrompt = (
  overrides: Partial<PromptState> = {},
): PromptState => {
  const prompt: PromptState = {
    kind: "prompt",
    prompt: "Enter text",
    options: {
      inputLabel: "Enter text",
    },
    value: "racecar",
    submitted: false,
    resolve: () => undefined,
    reject: () => undefined,
    ...overrides,
  };

  return {
    ...prompt,
    submitted: overrides.submitted ?? prompt.submitted,
  };
};

export const buildConfirm = (
  overrides: Partial<ConfirmState> = {},
): ConfirmState => {
  return {
    message: "Leave the playground now?",
    confirmLabel: "Yes",
    cancelLabel: "No",
    selectedIndex: 0,
    resolve: () => undefined,
    ...overrides,
  };
};

export const buildBenchmarkState = (): DashboardState => {
  return {
    ...buildBaseState(),
    baseMode: "chart",
    lessonTitle: "Read · Bubble Sort",
    lessonLines: [
      "Benchmark mode keeps the read pane visible.",
      "The assistant prompt should sit between the read pane and the bars.",
    ],
    session: {
      active: true,
      title: "Bubble Sort",
      preview: undefined,
      chart: {
        kind: "benchmark",
        tableOffset: 0,
        chart: {
          title: "Bubble Sort — O(n²)",
          notes: [],
          measured: { x: ["5", "10", "15"], y: [5, 25, 50] },
          expected: { label: "O(n²)", x: ["5", "10", "15"], y: [4, 24, 49] },
          table: {
            headers: ["#", "size", "avg ms", "order"],
            rows: [
              ["1", "5", "0.001", "O(n²)"],
              ["2", "10", "0.004", "O(n²)"],
              ["3", "15", "0.009", "O(n²)"],
            ],
          },
          bars: { titles: ["1", "2", "3"], data: [5, 25, 50] },
        },
      },
    },
  };
};

export const buildMenu = (overrides: Partial<MenuState> = {}): MenuState => {
  return {
    kind: "menu",
    title: "Measured menu",
    items: [
      {
        key: "benchmark",
        label: "Benchmark",
        original: {
          key: "algorithms",
          label: "Algorithms",
          topics: Array.from({ length: 24 }, (_, index) => ({
            key: `topic-${index + 1}`,
            label: `Topic ${index + 1}`,
            group: "algorithms",
            algorithmCategory: index % 2 === 0 ? "practice" : "measured",
            category: index < 12 ? "Dynamic Programming" : "Graphs",
            description: `Topic ${index + 1} description`,
            modes: [{ mode: "read", run: async () => undefined }],
          })),
        },
      },
      {
        key: "compare",
        label: "Compare",
        original: { key: "compare" },
      },
    ],
    selectedIndex: 0,
    resolving: false,
    resolve: () => undefined,
    ...overrides,
  };
};
