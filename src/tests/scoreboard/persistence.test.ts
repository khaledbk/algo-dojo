import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  createEmptyScoreboardState,
  loadScoreboardState,
  saveScoreboardState,
} from "@/app/services/scoreboard/persistence";

test("scoreboard persistence stores an encrypted payload and round-trips", () => {
  const dataDirectory = mkdtempSync(join(tmpdir(), "scoreboard-persistence-"));

  try {
    const paths = {
      dataDirectory,
      payloadFile: join(dataDirectory, "scoreboard.enc.json"),
      keyFile: join(dataDirectory, "scoreboard.key.json"),
    };
    const state = createEmptyScoreboardState();
    state.updatedAt = "2026-05-20T12:34:56.000Z";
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
                  note: "answered a",
                },
              ],
            },
          ],
        },
      ],
    };
    state.modes.quiz.allTimeHigh = 90;
    state.modes.quiz.lastTimeHigh = 90;

    saveScoreboardState(state, paths);

    const encryptedPayload = readFileSync(paths.payloadFile, "utf8");

    assert.doesNotMatch(encryptedPayload, /AI Evaluation/);
    assert.doesNotMatch(encryptedPayload, /score-1/);

    const restored = loadScoreboardState(paths);

    assert.deepEqual(restored, state);
  } finally {
    rmSync(dataDirectory, { recursive: true, force: true });
  }
});
