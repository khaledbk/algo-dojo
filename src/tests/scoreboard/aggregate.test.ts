import assert from "node:assert/strict";
import test from "node:test";
import { ScoreboardAggregate } from "@/app/services/scoreboard/aggregate";
import { createEmptyScoreboardState } from "@/app/services/scoreboard/persistence";
import type {
  ScoreboardSessionDescriptor,
  ScoreboardSessionSnapshot,
} from "@/app/services/scoreboard/types";

const descriptor: ScoreboardSessionDescriptor = {
  mode: "quiz",
  itemId: "binary-search",
  label: "Binary Search Quiz",
  topicLabel: "Search",
};

const buildSnapshot = (
  overrides: Partial<ScoreboardSessionSnapshot> = {},
): ScoreboardSessionSnapshot => {
  return {
    earnedScore: 18,
    possibleScore: 20,
    completionPercent: 100,
    passed: true,
    detailSections: [
      {
        id: "answers",
        label: "Answers",
        entries: [
          {
            id: "q1",
            label: "Question 1",
            status: "correct",
            earnedScore: 5,
            possibleScore: 5,
            completed: true,
          },
        ],
      },
    ],
    ...overrides,
  };
};

test("scoreboard aggregate appends a completed session and syncs entry and mode highs", () => {
  const aggregate = new ScoreboardAggregate(createEmptyScoreboardState());

  const record = aggregate.recordSession({
    descriptor,
    startedAt: "2026-05-21T10:00:00.000Z",
    endedAt: "2026-05-21T10:05:00.000Z",
    sessionId: "score-1",
    completed: true,
    origin: { kind: "standalone" },
    snapshot: buildSnapshot(),
  });

  const state = aggregate.getState();
  const entry = state.modes.quiz.entries[descriptor.itemId];

  assert.equal(record.normalizedScore, 90);
  assert.equal(entry.sessions.length, 1);
  assert.equal(entry.lastTimeHigh, 90);
  assert.equal(entry.allTimeHigh, 90);
  assert.equal(state.modes.quiz.lastTimeHigh, 90);
  assert.equal(state.modes.quiz.allTimeHigh, 90);
  assert.equal(state.updatedAt, "2026-05-21T10:05:00.000Z");
});

test("scoreboard aggregate keeps all-time highs monotonic across lower completed runs", () => {
  const aggregate = new ScoreboardAggregate(createEmptyScoreboardState());

  aggregate.recordSession({
    descriptor,
    startedAt: "2026-05-21T10:00:00.000Z",
    endedAt: "2026-05-21T10:05:00.000Z",
    sessionId: "score-1",
    completed: true,
    origin: { kind: "standalone" },
    snapshot: buildSnapshot(),
  });

  aggregate.recordSession({
    descriptor,
    startedAt: "2026-05-21T11:00:00.000Z",
    endedAt: "2026-05-21T11:05:00.000Z",
    sessionId: "score-2",
    completed: true,
    origin: { kind: "standalone" },
    snapshot: buildSnapshot({
      earnedScore: 12,
      possibleScore: 20,
      completionPercent: 80,
      passed: false,
    }),
  });

  const state = aggregate.getState();
  const entry = state.modes.quiz.entries[descriptor.itemId];

  assert.equal(entry.lastTimeHigh, 60);
  assert.equal(entry.allTimeHigh, 90);
  assert.equal(state.modes.quiz.lastTimeHigh, 60);
  assert.equal(state.modes.quiz.allTimeHigh, 90);
});

test("scoreboard aggregate preserves partial runs without changing high-water marks", () => {
  const aggregate = new ScoreboardAggregate(createEmptyScoreboardState());

  const record = aggregate.recordSession({
    descriptor,
    startedAt: "2026-05-21T12:00:00.000Z",
    endedAt: "2026-05-21T12:03:00.000Z",
    sessionId: "score-3",
    completed: false,
    origin: { kind: "standalone" },
    snapshot: buildSnapshot({
      earnedScore: 3,
      possibleScore: 10,
      completionPercent: 35,
      passed: null,
    }),
  });

  const state = aggregate.getState();
  const entry = state.modes.quiz.entries[descriptor.itemId];

  assert.equal(record.completed, false);
  assert.equal(record.normalizedScore, 30);
  assert.equal(entry.sessions.length, 1);
  assert.equal(entry.lastTimeHigh, 0);
  assert.equal(entry.allTimeHigh, 0);
  assert.equal(state.modes.quiz.lastTimeHigh, 0);
  assert.equal(state.modes.quiz.allTimeHigh, 0);
});

test("scoreboard aggregate normalizes scores and stores an immutable copy of detail sections", () => {
  const aggregate = new ScoreboardAggregate(createEmptyScoreboardState());
  const snapshot = buildSnapshot({
    earnedScore: 8.7,
    possibleScore: -2,
    completionPercent: 135.4,
    detailSections: [
      {
        id: "answers",
        label: "Answers",
        entries: [
          {
            id: "q1",
            label: "Question 1",
            status: "partial",
            earnedScore: 2,
            possibleScore: 5,
            completed: false,
            note: "work in progress",
          },
        ],
      },
    ],
  });

  const record = aggregate.recordSession({
    descriptor,
    startedAt: "2026-05-21T13:00:00.000Z",
    endedAt: "2026-05-21T13:02:00.000Z",
    sessionId: "score-4",
    completed: true,
    origin: { kind: "standalone" },
    snapshot,
  });

  const storedEntry = snapshot.detailSections[0]?.entries[0];

  assert.ok(storedEntry);
  storedEntry.label = "Mutated later";

  assert.equal(record.earnedScore, 9);
  assert.equal(record.possibleScore, 0);
  assert.equal(record.completionPercent, 100);
  assert.equal(record.normalizedScore, 0);
  assert.equal(record.detailSections[0]?.entries[0]?.label, "Question 1");
});
