import assert from "node:assert/strict";
import test from "node:test";
import stripAnsi from "strip-ansi";
import {
  buildScoreboardItemView,
  buildScoreboardSummary,
} from "@/app/services/scoreboard/presentation";
import { createEmptyScoreboardState } from "@/app/services/scoreboard/persistence";
import type { ScoreboardCatalog } from "@/app/services/scoreboard/types";

test("scoreboard summary separates completed runs from partial runs", () => {
  const catalog: ScoreboardCatalog = {
    modes: {
      quiz: {
        label: "Quiz",
        items: [
          {
            mode: "quiz",
            itemId: "ai-evaluation",
            label: "AI Evaluation",
            topicLabel: "AI",
            unitLabel: "question",
            unitCount: 10,
          },
          {
            mode: "quiz",
            itemId: "ddd",
            label: "DDD Fundamentals",
            topicLabel: "DDD",
            unitLabel: "question",
            unitCount: 8,
          },
        ],
      },
      assessment: {
        label: "Assessment",
        items: [],
      },
      challenge: {
        label: "Challenges",
        items: [],
      },
      exam: {
        label: "Exams",
        items: [],
      },
    },
  };
  const state = createEmptyScoreboardState();
  state.modes.quiz.entries["ai-evaluation"] = {
    itemId: "ai-evaluation",
    label: "AI Evaluation",
    topicLabel: "AI",
    allTimeHigh: 80,
    lastTimeHigh: 80,
    sessions: [
      {
        sessionId: "complete-1",
        startedAt: "2026-05-19T10:00:00.000Z",
        endedAt: "2026-05-19T10:10:00.000Z",
        completed: true,
        completionPercent: 100,
        normalizedScore: 80,
        earnedScore: 16,
        possibleScore: 20,
        passed: true,
        origin: { kind: "standalone" },
        detailSections: [],
      },
      {
        sessionId: "partial-1",
        startedAt: "2026-05-20T10:00:00.000Z",
        endedAt: "2026-05-20T10:03:00.000Z",
        completed: false,
        completionPercent: 50,
        normalizedScore: 40,
        earnedScore: 8,
        possibleScore: 20,
        passed: null,
        origin: { kind: "exam", itemId: "quick", label: "Quick exam" },
        detailSections: [],
      },
    ],
  };
  state.modes.quiz.allTimeHigh = 80;
  state.modes.quiz.lastTimeHigh = 80;

  const summary = buildScoreboardSummary({ state, catalog });
  const quizSummary = summary.modes.quiz;
  const aiItem = quizSummary.items.find(
    (item) => item.itemId === "ai-evaluation",
  );
  const dddItem = quizSummary.items.find((item) => item.itemId === "ddd");

  assert.equal(quizSummary.completedItems, 1);
  assert.equal(quizSummary.totalItems, 2);
  assert.equal(quizSummary.completionPercent, 50);
  assert.equal(aiItem?.completedRuns, 1);
  assert.equal(aiItem?.partialRuns, 1);
  assert.equal(aiItem?.allTimeHigh, 80);
  assert.equal(aiItem?.latestRun?.completed, false);
  assert.equal(aiItem?.latestCompletedRun?.normalizedScore, 80);
  assert.equal(aiItem?.topicCompletionPercent, 100);
  assert.equal(dddItem?.totalRuns, 0);
  assert.equal(dddItem?.modeCompletionPercent, 50);
});

test("scoreboard item view renders the latest run breakdown as a colored table", () => {
  const catalog: ScoreboardCatalog = {
    modes: {
      quiz: {
        label: "Quiz",
        items: [
          {
            mode: "quiz",
            itemId: "ai-evaluation",
            label: "AI Evaluation",
            topicLabel: "AI",
            unitLabel: "question",
            unitCount: 10,
          },
        ],
      },
      assessment: { label: "Assessment", items: [] },
      challenge: { label: "Challenges", items: [] },
      exam: { label: "Exams", items: [] },
    },
  };
  const state = createEmptyScoreboardState();
  state.modes.quiz.entries["ai-evaluation"] = {
    itemId: "ai-evaluation",
    label: "AI Evaluation",
    topicLabel: "AI",
    allTimeHigh: 90,
    lastTimeHigh: 90,
    sessions: [
      {
        sessionId: "score-1",
        startedAt: "2026-05-20T12:00:00.000Z",
        endedAt: "2026-05-20T12:34:56.000Z",
        completed: true,
        completionPercent: 100,
        normalizedScore: 90,
        earnedScore: 18,
        possibleScore: 20,
        passed: true,
        origin: { kind: "standalone" },
        detailSections: [
          {
            id: "questions",
            label: "Answered questions",
            entries: [
              {
                id: "q1",
                label: "Q1",
                status: "correct",
                earnedScore: 5,
                possibleScore: 5,
                completed: true,
                note: "answered c",
              },
              {
                id: "q2",
                label: "Q2",
                status: "missed",
                earnedScore: 0,
                possibleScore: 4,
                completed: true,
                note: "answered false · correct true",
              },
            ],
          },
        ],
      },
    ],
  };
  state.modes.quiz.allTimeHigh = 90;
  state.modes.quiz.lastTimeHigh = 90;

  const summary = buildScoreboardSummary({ state, catalog });
  const itemSummary = summary.modes.quiz.items[0];

  assert.ok(itemSummary !== undefined);

  const view = buildScoreboardItemView({
    modeSummary: summary.modes.quiz,
    itemSummary,
  });
  const plain = stripAnsi(view.lines.join("\n"));

  assert.equal(view.renderer, "code");
  assert.match(plain, /Answered questions/);
  assert.match(plain, /┌/);
  assert.match(plain, /Item/);
  assert.match(plain, /Result/);
  assert.match(plain, /detail: answer c/);
  assert.match(plain, /detail: answer false ->\s+true/);
  assert.doesNotMatch(
    plain,
    /Q1 · correct · 5\/5 · answered c|Q2 · missed · 0\/4 · answered false · correct true/,
  );
});
