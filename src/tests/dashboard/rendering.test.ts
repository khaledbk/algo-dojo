import assert from "node:assert/strict";
import test from "node:test";
import chalk from "chalk";
import stripAnsi from "strip-ansi";
import { buildReadBody } from "@/app/flows/modes/read";
import {
  getMenuDetailsView,
  renderDashboard,
  resolveNextScrollOffset,
} from "@/app/dashboard/ink/app";
import { fitLines } from "@/app/ink/text";
import type {
  ConfirmState,
  DashboardState,
  MenuState,
  PromptState,
} from "@/app/dashboard/ink/store";
import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";
import { theme } from "@/utils/terminalTheme";

const ANSI_TRUECOLOR_FOREGROUND_PATTERN = new RegExp(
  String.raw`\u001b\[[0-9;]*38;2;\d+;\d+;\d+m`,
);
const ANSI_TRUECOLOR_BACKGROUND_PATTERN = new RegExp(
  String.raw`\u001b\[[0-9;]*48;2;\d+;\d+;\d+m`,
);

const buildSystemSnapshot = (): DashboardSystemSnapshot => {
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

const buildBaseState = (): DashboardState => {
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

const buildPrompt = (overrides: Partial<PromptState> = {}): PromptState => {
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

const buildConfirm = (overrides: Partial<ConfirmState> = {}): ConfirmState => {
  return {
    message: "Leave the playground now?",
    confirmLabel: "Yes",
    cancelLabel: "No",
    selectedIndex: 0,
    resolve: () => undefined,
    ...overrides,
  };
};

const buildBenchmarkState = (): DashboardState => {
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

const buildMenu = (overrides: Partial<MenuState> = {}): MenuState => {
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

test("prompt rendering shows the typed value inside the input frame", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      interaction: buildPrompt(),
    },
    120,
    36,
  );

  assert.match(output, /racecar/);
});

test("assistant prompt clears immediately after submit when configured", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      interaction: buildPrompt({
        submitted: true,
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          clearOnSubmit: true,
          placeholder: "Ask about this benchmark",
        },
      }),
    },
    120,
    24,
  );

  assert.doesNotMatch(output, /racecar/);
  assert.match(output, /Ask about this benchmark/);
});

test("confirm rendering keeps both actions on one centered row", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      confirm: buildConfirm({
        confirmLabel: "Yes, leave this exam",
        cancelLabel: "No, continue this exam",
      }),
    },
    120,
    36,
  );

  const combinedChoiceLine = output
    .split("\n")
    .map((line) => stripAnsi(line))
    .find((line) => {
      return (
        line.includes("No, continue this exam") &&
        line.includes("Yes, leave this exam")
      );
    });

  assert.ok(combinedChoiceLine);
});

test("chart rendering places the assistant prompt above the bars", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      interaction: buildPrompt({
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          preserveMainText: true,
          minRows: 2,
        },
      }),
    },
    120,
    36,
  );

  const lines = output.split("\n").map((line) => stripAnsi(line));
  const assistantLineIndex = lines.findIndex((line) =>
    line.includes("Ai Assistant"),
  );
  const sampleTimingsLineIndex = lines.findIndex((line) =>
    line.includes(" Sample timings "),
  );

  assert.notEqual(assistantLineIndex, -1);
  assert.notEqual(sampleTimingsLineIndex, -1);
  assert.ok(assistantLineIndex < sampleTimingsLineIndex);
});

test("chart rendering keeps the graph legend visible inside the dashboard frame", () => {
  const output = renderDashboard(buildBenchmarkState(), 160, 40);

  assert.match(output, /Legend:/);
  assert.match(output, /expected O\(n²\)/);
});

test("fitLines clamps oversized scroll to the last visible lines", () => {
  const lines = fitLines({
    lines: ["alpha", "beta", "gamma"],
    width: 20,
    height: 2,
    scroll: Number.MAX_SAFE_INTEGER,
    wrap: false,
  }).map((line) => stripAnsi(line).trimEnd());

  assert.deepEqual(lines, ["beta", "gamma"]);
});

test("resolveNextScrollOffset normalizes a sentinel scroll before moving", () => {
  assert.equal(resolveNextScrollOffset(Number.MAX_SAFE_INTEGER, 14, -1), 13);
  assert.equal(resolveNextScrollOffset(Number.MAX_SAFE_INTEGER, 14, 1), 14);
});

test("menu rendering stays on the menu while a selection is resolving", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      lessonTitle: "Read · Last widget",
      lessonLines: ["stale read widget"],
      interaction: buildMenu({ resolving: true }),
    },
    120,
    36,
  );

  assert.match(output, /Measured menu/);
  assert.doesNotMatch(output, /stale read widget/);
});

test("benchmark read pane honors lessonScroll", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      lessonScroll: 10,
      lessonLines: Array.from(
        { length: 24 },
        (_, index) => `Benchmark read line ${index + 1}`,
      ),
    },
    120,
    24,
  );

  assert.match(output, /Benchmark read line 10|Benchmark read line 11/);
  assert.doesNotMatch(output, /Benchmark read line 1(?!\d)/);
});

test("source-backed benchmark screen keeps full binary search source readable", async () => {
  const readBody = await buildReadBody(
    {
      title: "Read · Binary Search",
      sourcePaths: ["src/algorithms/search/binary.ts"],
    },
    { includeContinueHint: false },
  );
  const output = renderDashboard(
    {
      ...buildBaseState(),
      breadcrumb: [
        "Playground",
        "Algorithms",
        "Measure",
        "Search",
        "Binary Search",
        "Benchmark",
      ],
      lessonTitle: "Read · Binary Search",
      lessonRenderer: "code",
      lessonLines: [
        ...readBody,
        "",
        "── Benchmark ──",
        "Benchmark input is below. Use Up/Down to scroll this section while typing.",
        "Press Enter to submit the current value. Ctrl-B goes back. Esc quits.",
      ],
      sideMetrics: {
        title: "Benchmark · Binary Search",
        stageLabel:
          "Binary search repeatedly cuts a sorted array in half to find the target range quickly.",
        rows: [
          ["Technique", "Divide and Conquer"],
          ["Expected growth", "O(log n)"],
          ["Note 3", "It only works correctly on sorted input."],
        ],
      },
    },
    160,
    28,
  );
  const plain = stripAnsi(output);

  assert.match(
    plain,
    /export const binarySearch = \(values: number\[], target: number\): number => \{/,
  );
  assert.match(
    plain,
    /const middleIndex = Math\.floor\(\(leftIndex \+ rightIndex\) \/ 2\);/,
  );
  assert.match(plain, /const middleValue = values\[middleIndex\];/);
  assert.doesNotMatch(output, ANSI_TRUECOLOR_FOREGROUND_PATTERN);
  assert.doesNotMatch(output, ANSI_TRUECOLOR_BACKGROUND_PATTERN);
});

test("code-mode lesson wraps long assistant transcript lines instead of clipping them", () => {
  const output = renderDashboard(
    {
      ...buildBenchmarkState(),
      lessonRenderer: "code",
      lessonLines: [
        "Read header",
        "",
        "── Ai Assistant ──",
        "",
        "[candidate]: explain bubble sort",
        "[ai-assistant]: The time complexity of bubble sort is O(n^2) for average and worst cases, and O(n) for the best case when the array is already sorted. The auxiliary space complexity stays O(1) because it sorts in place.\n\nThe technique is described as incremental, which means the algorithm expands a sorted prefix one swap at a time until each pass pushes the next largest value into position.",
      ],
    },
    120,
    36,
  );

  assert.doesNotMatch(output, /\.\.\.|…/);
  assert.match(output, /The auxiliary space complexity stays O\(1\)/);
  assert.match(output, /The technique is described as incremental/);
});

test("code-mode lesson wraps long worked-example lines instead of clipping them", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonRenderer: "code",
      lessonLines: [
        'Worked example: {"items":[{"weight":1,"value":1},{"weight":3,"value":4},{"weight":4,"value":5},{"weight":5,"value":7}],"capacity":7}',
      ],
    },
    120,
    24,
  );

  assert.doesNotMatch(output, /\.\.\.|…/);
  assert.match(output, /capacity":7/);
});

test("menu details pane renders grouped catalogue sections without a repeated modes column", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      interaction: buildMenu(),
    },
    160,
    36,
  );

  assert.match(output, /Benchmark · 24 topics/);
  assert.match(output, /Practice/);
  assert.match(output, /Measure/);
  assert.match(output, /Dynamic Programming/);
  assert.match(output, /Graphs/);
  assert.match(output, /Topic 1/);
  assert.doesNotMatch(output, /Modes/);
});

test("menu details view leaves a gap under titles and a separator between grouped tables", () => {
  const view = getMenuDetailsView({
    menu: buildMenu(),
    width: 80,
    height: 80,
    scroll: 0,
  });
  const lines = view.lines.map((line) => stripAnsi(line));

  const practiceIndex = lines.findIndex((line) => line.trim() === "Practice");
  const measureIndex = lines.findIndex((line) => line.trim() === "Measure");
  const sectionSeparatorIndex = lines.findIndex((line) =>
    /^─+$/.test(line.trim()),
  );

  assert.equal(lines[0]?.trim(), "");
  assert.notEqual(practiceIndex, -1);
  assert.notEqual(measureIndex, -1);
  assert.notEqual(sectionSeparatorIndex, -1);
  assert.equal(lines[practiceIndex + 1]?.trim(), "");
  assert.equal(lines[sectionSeparatorIndex - 1]?.trim(), "");
  assert.equal(lines[sectionSeparatorIndex + 1]?.trim(), "");
  assert.ok(practiceIndex < sectionSeparatorIndex);
  assert.ok(sectionSeparatorIndex < measureIndex);
  assert.equal(lines[measureIndex + 1]?.trim(), "");
});

test("menu details view renders grouped topics as prose instead of table rows", () => {
  const view = getMenuDetailsView({
    menu: buildMenu(),
    width: 120,
    height: 80,
    scroll: 0,
  });
  const topicLine = view.lines.find((line) =>
    stripAnsi(line).includes("Topic 1 · Topic 3"),
  );

  assert.ok(topicLine !== undefined);
  assert.ok(topicLine.includes(theme.value("Topic 1")));
  assert.equal(topicLine.includes(chalk.green("│")), false);
});

test("single non-scoreboard topic details pane focuses on the topic description", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      interaction: buildMenu({
        title: "Pick a topic in Sort",
        items: [
          {
            key: "bubble-sort",
            label: "Bubble Sort",
            original: {
              topic: {
                key: "bubble-sort",
                label: "Bubble Sort",
                group: "algorithms",
                algorithmCategory: "measured",
                category: "Sort",
                description:
                  "Compare the classic exchange sort against quadratic growth and inspect the swaps that keep the pass-by-pass behavior easy to follow.",
                modes: [{ mode: "benchmark", run: async () => undefined }],
              },
            },
          },
        ],
      }),
    },
    160,
    36,
  );

  assert.match(output, /Measure · Sort/);
  assert.match(output, /classic exchange sort against quadratic growth/i);
  assert.doesNotMatch(output, /Topic summary/);
  assert.doesNotMatch(output, /Available modes/);
  assert.doesNotMatch(output, /Bubble Sort · 1 mode/);
});

test("mode picker details pane shows the selected mode without rendering a table", () => {
  const view = getMenuDetailsView({
    menu: buildMenu({
      title: "Pick a Learning Mode for Bubble Sort",
      navigation: {
        headerNote: [
          "Compare the classic exchange sort against quadratic growth.",
          "Available modes: Benchmark",
        ],
      },
      items: [
        {
          key: "benchmark",
          label: "Benchmark",
          details: "Measure runtime against the theoretical Big-O curve.",
          original: { adapterIndex: 0 },
        },
      ],
    }),
    width: 80,
    height: 20,
    scroll: 0,
  });
  const text = view.lines.map((line) => stripAnsi(line)).join("\n");

  assert.match(
    text,
    /Compare the classic exchange sort against quadratic growth/,
  );
  assert.match(text, /Measure runtime against the theoretical Big-O curve/);
  assert.doesNotMatch(text, /Available modes:/);
  assert.doesNotMatch(text, /Purpose/);
});

test("prompt screens keep the preserved read pane scrollable", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonScroll: 8,
      lessonLines: Array.from(
        { length: 24 },
        (_, index) => `Practice read line ${index + 1}`,
      ),
      interaction: buildPrompt({
        options: {
          inputLabel: "Your answer",
          multiline: true,
          preserveMainText: true,
          scrollMainTextWithArrows: true,
        },
      }),
    },
    120,
    24,
  );

  assert.match(output, /Practice read line 8|Practice read line 9/);
  assert.doesNotMatch(output, /Practice read line 1(?!\d)/);
});

test("lesson rendering keeps transcript on the left and input in the side pane", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      lessonRenderer: "code",
      lessonTitle: "Scoreboard · AI Foundations",
      lessonLines: [
        "Score snapshot stays in the left pane.",
        "Use arrow keys to keep reading the scoreboard history.",
        "",
        "── Ai Assistant ──",
        "[candidate]: explain the missed question",
        "[ai-assistant]: The score transcript stays scrollable on the left, and the answer wraps instead of clipping when the message becomes much longer than the available row width in the scoreboard lesson pane.",
      ],
      sideMetrics: {
        title: "Scoreboard · AI Foundations",
        stageLabel: "Quiz · AI",
        progressPercent: 100,
        primaryMetricLabel: "Score",
        primaryMetricPercent: 94,
        rows: [
          ["Topic", "AI"],
          ["Runs", "3 total · 2 done"],
        ],
        detailLines: [
          `${theme.success("Q1:")} ${theme.value("What does encapsulation protect in object-oriented design?")}`,
          "",
          `${theme.error("Q2:")} ${theme.value("Which statement about inheritance is incorrect for this quiz review?")}`,
          "",
          `${theme.success("Q3:")} ${theme.value("Why can polymorphism reduce conditional branching in client code?")}`,
        ],
      },
      interaction: buildPrompt({
        options: {
          inputLabel: "Ai Assistant",
          promptStyle: "assistant",
          promptPane: "side",
          placeholder: "Ask about this scoreboard",
          preserveMainText: true,
          scrollMainTextWithArrows: true,
          minRows: 3,
        },
      }),
    },
    120,
    28,
  );

  const plain = stripAnsi(output);
  const progressLine = plain
    .split("\n")
    .find((line) => line.includes("Progress:"));
  const scoreLine = plain.split("\n").find((line) => line.includes("Score:"));

  assert.match(plain, /Scoreboard · AI Foundations/);
  assert.match(plain, /explain the missed question/);
  assert.match(plain, /the answer wraps instead of clipping/);
  assert.match(plain, /Q1: What does encapsulation protect/);
  assert.match(plain, /racecar/);
  assert.ok(progressLine !== undefined);
  assert.ok(scoreLine !== undefined);
  assert.equal(progressLine?.indexOf("█"), scoreLine?.indexOf("█"));
  assert.doesNotMatch(plain, /\.\.\.|…/);
  assert.equal((plain.match(/Ai Assistant/g) ?? []).length, 2);
  assert.match(plain, /←\/→ details/);
});

test("details pane scrolls long question lists without clipping labels or text", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      sidePaneScroll: 10,
      lessonTitle: "Scoreboard · Scroll check",
      sideMetrics: {
        title: "Scoreboard · Scroll check",
        stageLabel: "Assessment · OOP",
        progressPercent: 88,
        primaryMetricLabel: "Score",
        primaryMetricPercent: 72,
        rows: [["Topic", "OOP"]],
        detailLines: Array.from({ length: 18 }, (_, index) => {
          const marker =
            index % 2 === 0
              ? theme.success(`Q${index + 1}:`)
              : theme.error(`Q${index + 1}:`);

          return `${marker} ${theme.value(`This is the full text for question ${index + 1} in the scrollable details pane.`)}`;
        }),
      },
    },
    120,
    20,
  );

  const plain = stripAnsi(output);

  assert.doesNotMatch(plain, /Q1: This is the full text for question 1/);
  assert.match(plain, /Q3: This is the full text for question 3/);
  assert.match(plain, /Q6: This is the full text for question 6/);
  assert.doesNotMatch(plain, /\.\.\.|…/);
  assert.match(plain, /←\/→ details/);
});

test("scoreboard menu details pane shows progress instead of mode labels", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      interaction: buildMenu({
        title: "Scoreboard menu",
        items: [
          {
            key: "quiz",
            label: "Quiz",
            original: {
              key: "scoreboard",
              label: "Scoreboard",
              topics: [
                {
                  key: "scoreboard-quiz-ai",
                  label: "AI Evaluation",
                  group: "scoreboard",
                  category: "Quiz",
                  description:
                    "AI · best 80% · last 80% · latest 80% · progress 100% · 1 done / 0 partial",
                  hint: "best 80% · last 80% · completion 100% · 1 done / 0 partial",
                  modes: [{ mode: "scoreboard", run: async () => undefined }],
                },
              ],
            },
          },
        ],
      }),
    },
    160,
    36,
  );

  assert.match(output, /Progress/);
  assert.match(output, /best 80%/);
  assert.doesNotMatch(output, /Modes/);
  assert.doesNotMatch(output, /Scoreboard\s*$/m);
});

test("single scoreboard topic details pane shows score details instead of mode details", () => {
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      interaction: buildMenu({
        title: "Pick a topic in Quiz",
        items: [
          {
            key: "ai-foundations",
            label: "AI Foundations",
            original: {
              topic: {
                key: "scoreboard-quiz-ai-foundations",
                label: "AI Foundations",
                group: "scoreboard",
                category: "Quiz",
                description:
                  "AI · best 80% · last 70% · latest 70% · progress 100% · 2 done / 1 partial",
                hint: "best 80% · last 70% · completion 100% · 2 done / 1 partial",
                detailsRows: [
                  ["Best score", "80%"],
                  ["Last completed", "70%"],
                  ["Latest score", "70%"],
                  ["Latest completion", "100%"],
                  ["Topic completion", "100%"],
                  ["Runs saved", "3"],
                  ["Saved progress", "2 completed · 1 partial"],
                ],
                modes: [{ mode: "scoreboard", run: async () => undefined }],
              },
            },
          },
        ],
      }),
    },
    160,
    36,
  );

  assert.match(output, /AI Foundations · score history/);
  assert.doesNotMatch(output, /Topic summary/);
  assert.match(output, /Score details/);
  assert.match(output, /Best score/);
  assert.match(output, /Last completed/);
  assert.doesNotMatch(output, /Available modes/);
  assert.doesNotMatch(output, /AI Foundations · 1 mode/);
});

test("quiz selection focus pane keeps the full selected answer visible", () => {
  const selectedAnswer =
    "An abstract class can hold state and partial implementations; an interface defines a contract and cannot own instance state.";
  const output = renderDashboard(
    {
      ...buildBaseState(),
      baseMode: "menu",
      session: {
        active: true,
        title: "AI Foundations Quiz",
        preview: undefined,
        chart: null,
      },
      interaction: buildMenu({
        title:
          "Which statement most accurately describes the practical difference between an interface and an abstract class?",
        navigation: {
          backLabel: "Quit this session",
          headerNote: ["Module: AI Foundations", "Level: mid | Score: 5"],
          preserveSidePane: true,
        },
        items: [
          {
            key: "a",
            label: selectedAnswer,
            hint: "c",
            original: { key: "a" },
          },
          {
            key: "b",
            label:
              "An interface cannot have any method bodies under any circumstance",
            hint: "d",
            original: { key: "b" },
          },
          {
            key: "c",
            label:
              "A class can implement multiple abstract classes but only one interface",
            hint: "a",
            original: { key: "c" },
          },
          {
            key: "d",
            label:
              "Interfaces are compiled; abstract classes are interpreted at runtime",
            hint: "b",
            original: { key: "d" },
          },
        ],
      }),
    },
    120,
    36,
  );

  const plain = stripAnsi(output).replace(/\s+/g, " ");
  assert.match(plain, /cannot own instance state\./);
  assert.match(plain, /1\. An abstract class can hold state and partial/);
  assert.match(output, /┌ Answers /);
  assert.doesNotMatch(
    output,
    /┌ Which statement most accurately describes the practical difference b/,
  );
});
