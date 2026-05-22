import assert from "node:assert/strict";
import test from "node:test";
import chalk from "chalk";
import stripAnsi from "strip-ansi";
import { getMenuDetailsView, renderDashboard } from "@/app/dashboard/ink/app";
import { theme } from "@/utils/terminalTheme";
import {
  buildBaseState,
  buildMenu,
} from "@/tests/dashboard/rendering.fixtures";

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
