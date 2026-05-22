import assert from "node:assert/strict";
import test from "node:test";
import {
  buildScoreboardAssistantContextPacket,
  loadScoreboardDetailQuestionPreviews,
} from "@/ai/assistant/scoreboard/context";
import { loadContentRepository } from "@/content/repository";

test("scoreboard assistant context packet loads quiz question text and explanation", async () => {
  const repository = loadContentRepository();
  const module = repository.quizModules[0];
  const question = module?.questions[0];

  assert.ok(module);
  assert.ok(question);

  const packet = await buildScoreboardAssistantContextPacket({
    itemSummary: {
      mode: "quiz",
      itemId: module.moduleKey,
      label: module.moduleLabel,
      topicLabel: module.topic,
      unitLabel: "question",
      unitCount: module.questions.length,
      details: module.description,
      sessions: [],
      totalRuns: 1,
      completedRuns: 1,
      partialRuns: 0,
      allTimeHigh: 94,
      lastTimeHigh: 94,
      latestRun: {
        sessionId: "score-1",
        startedAt: "2026-05-20T10:00:00.000Z",
        endedAt: "2026-05-20T10:05:00.000Z",
        completed: true,
        completionPercent: 100,
        normalizedScore: 94,
        earnedScore: question.score,
        possibleScore: question.score,
        passed: true,
        origin: { kind: "standalone" },
        detailSections: [
          {
            id: "questions",
            label: "Answered questions",
            entries: [
              {
                id: question.id,
                label: "Q1",
                status: "correct",
                earnedScore: question.score,
                possibleScore: question.score,
                completed: true,
                note: "answered a",
              },
            ],
          },
        ],
      },
      latestCompletedRun: undefined,
      modeCompletionPercent: 100,
      topicCompletionPercent: 100,
    },
    lessonLines: [
      `${module.moduleLabel}`,
      `${module.topic} · saved score history`,
      "",
      "── Latest completed run breakdown ──",
      "Saved at 2026-05-20 10:05 · origin standalone",
    ],
    sideMetrics: {
      title: `Scoreboard · ${module.moduleLabel}`,
      stageLabel: `Quiz · ${module.topic}`,
      progressPercent: 100,
      primaryMetricLabel: "Score",
      primaryMetricPercent: 94,
      rows: [
        ["Topic", module.topic],
        ["Runs", "1 total · 1 done"],
      ],
    },
    sessionKey: "scoreboard-session-1",
    title: `Scoreboard · ${module.moduleLabel}`,
  });

  assert.ok(
    packet.sections.some((section) => section.id === "scoreboard-details"),
  );
  assert.ok(
    packet.sections.some((section) => {
      return section.text.includes(question.prompt);
    }),
  );
  assert.ok(
    packet.sections.some((section) => {
      return section.text.includes(question.explanation);
    }),
  );
});

test("scoreboard assistant context packet resolves exam child references back to source modules", async () => {
  const repository = loadContentRepository();
  const module = repository.quizModules[0];
  const question = module?.questions[0];

  assert.ok(module);
  assert.ok(question);

  const packet = await buildScoreboardAssistantContextPacket({
    itemSummary: {
      mode: "exam",
      itemId: "quick",
      label: "Quick exam",
      topicLabel: "Presets",
      unitLabel: "item",
      unitCount: 1,
      details: "1 quiz module",
      sessions: [],
      totalRuns: 1,
      completedRuns: 1,
      partialRuns: 0,
      allTimeHigh: 100,
      lastTimeHigh: 100,
      latestRun: {
        sessionId: "exam-1",
        startedAt: "2026-05-20T10:00:00.000Z",
        endedAt: "2026-05-20T10:15:00.000Z",
        completed: true,
        completionPercent: 100,
        normalizedScore: 100,
        earnedScore: 1,
        possibleScore: 1,
        passed: true,
        origin: { kind: "standalone" },
        detailSections: [
          {
            id: "items",
            label: "Exam items",
            entries: [
              {
                id: "quiz-1",
                label: module.moduleLabel,
                status: "completed",
                earnedScore: 1,
                possibleScore: 1,
                completed: true,
                note: "quiz",
                contextRef: `quiz:${module.moduleKey}`,
              },
            ],
          },
        ],
      },
      latestCompletedRun: undefined,
      modeCompletionPercent: 100,
      topicCompletionPercent: 100,
    },
    lessonLines: ["Quick exam", "── Exam summary ──", "Items completed: 1/1"],
    sideMetrics: null,
    sessionKey: "scoreboard-session-2",
    title: "Scoreboard · Quick exam",
  });

  assert.ok(
    packet.sections.some((section) => {
      return (
        section.title.includes("Exam item 1") &&
        section.text.includes(question.prompt)
      );
    }),
  );
});

test("scoreboard question previews expose saved quiz prompts with status tone", async () => {
  const repository = loadContentRepository();
  const module = repository.quizModules[0];
  const question = module?.questions[0];

  assert.ok(module);
  assert.ok(question);

  const previews = await loadScoreboardDetailQuestionPreviews({
    mode: "quiz",
    itemId: module.moduleKey,
    label: module.moduleLabel,
    topicLabel: module.topic,
    unitLabel: "question",
    unitCount: module.questions.length,
    details: module.description,
    sessions: [],
    totalRuns: 1,
    completedRuns: 1,
    partialRuns: 0,
    allTimeHigh: 94,
    lastTimeHigh: 94,
    latestRun: {
      sessionId: "score-2",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T10:05:00.000Z",
      completed: true,
      completionPercent: 100,
      normalizedScore: 94,
      earnedScore: question.score,
      possibleScore: question.score,
      passed: true,
      origin: { kind: "standalone" },
      detailSections: [
        {
          id: "questions",
          label: "Answered questions",
          entries: [
            {
              id: question.id,
              label: "Q1",
              status: "correct",
              earnedScore: question.score,
              possibleScore: question.score,
              completed: true,
            },
          ],
        },
      ],
    },
    latestCompletedRun: undefined,
    modeCompletionPercent: 100,
    topicCompletionPercent: 100,
  });

  assert.equal(previews[0]?.text, question.prompt);
  assert.equal(previews[0]?.statusTone, "green");
});
