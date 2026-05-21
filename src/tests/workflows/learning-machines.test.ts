import assert from "node:assert/strict";
import test from "node:test";
import { createActor } from "xstate";
import {
  assessmentSessionWorkflowMachine,
  benchmarkModeWorkflowMachine,
  challengeSessionWorkflowMachine,
  examSessionWorkflowMachine,
  quizSessionWorkflowMachine,
  readModeWorkflowMachine,
  runModeWorkflowMachine,
  scoreboardSessionWorkflowMachine,
  traceModeWorkflowMachine,
} from "@/app/workflows";

test("read, run, and trace workflows cover the core lesson loops", () => {
  const readActor = createActor(readModeWorkflowMachine);
  readActor.start();
  readActor.send({ type: "START", title: "Read · Heap Sort" });
  readActor.send({ type: "LESSON_READY" });
  readActor.send({ type: "CONTINUE" });
  assert.equal(readActor.getSnapshot().value, "completed");

  const runActor = createActor(runModeWorkflowMachine);
  runActor.start();
  runActor.send({ type: "START", title: "Run · Observer Pattern" });
  runActor.send({ type: "LESSON_READY" });
  runActor.send({ type: "INPUT_CONFIRMED" });
  runActor.send({ type: "RUN_COMPLETED" });
  runActor.send({ type: "RERUN" });
  runActor.send({ type: "INPUT_CONFIRMED" });
  runActor.send({ type: "RUN_COMPLETED" });
  runActor.send({ type: "OPEN_ASSISTANT" });
  runActor.send({ type: "ASSISTANT_DONE" });
  assert.equal(runActor.getSnapshot().value, "completed");
  assert.equal(runActor.getSnapshot().context.reruns, 1);

  const traceActor = createActor(traceModeWorkflowMachine);
  traceActor.start();
  traceActor.send({ type: "START", title: "Trace · Merge Sort" });
  traceActor.send({ type: "TRACE_READY" });
  traceActor.send({ type: "STEP" });
  traceActor.send({ type: "STEP" });
  traceActor.send({ type: "PLAY_TO_END" });
  assert.equal(traceActor.getSnapshot().value, "completed");
  assert.equal(traceActor.getSnapshot().context.stepCount, 2);

  readActor.stop();
  runActor.stop();
  traceActor.stop();
});

test("benchmark workflow supports assistant review and rerun decisions", () => {
  const actor = createActor(benchmarkModeWorkflowMachine);
  actor.start();

  actor.send({ type: "START", title: "Benchmark · Quick Sort" });
  actor.send({ type: "SCENARIO_SELECTED" });
  actor.send({ type: "INPUT_CONFIRMED" });
  actor.send({ type: "BENCHMARK_COMPLETED" });
  actor.send({ type: "OPEN_ASSISTANT" });
  actor.send({ type: "ASSISTANT_DONE" });
  actor.send({ type: "RERUN" });
  actor.send({ type: "INPUT_CONFIRMED" });
  actor.send({ type: "BENCHMARK_COMPLETED" });
  actor.send({ type: "OPEN_NEXT_STEP" });
  actor.send({ type: "CONTINUE" });

  assert.equal(actor.getSnapshot().value, "completed");
  assert.equal(actor.getSnapshot().context.reruns, 1);

  actor.stop();
});

test("quiz and assessment workflows record progress through reviewed answers", () => {
  const quizActor = createActor(quizSessionWorkflowMachine);
  quizActor.start();
  quizActor.send({ type: "START", title: "Quiz · Graphs" });
  quizActor.send({ type: "QUESTIONS_READY" });
  quizActor.send({ type: "ANSWER_SUBMITTED" });
  quizActor.send({ type: "ANSWER_EVALUATED", scoreDelta: 5 });
  quizActor.send({ type: "NEXT_QUESTION" });
  quizActor.send({ type: "ANSWER_SUBMITTED" });
  quizActor.send({ type: "ANSWER_EVALUATED", scoreDelta: 10 });
  quizActor.send({ type: "FINISH" });

  assert.equal(quizActor.getSnapshot().value, "completed");
  assert.equal(quizActor.getSnapshot().context.answeredQuestions, 2);
  assert.equal(quizActor.getSnapshot().context.totalScore, 15);

  const assessmentActor = createActor(assessmentSessionWorkflowMachine);
  assessmentActor.start();
  assessmentActor.send({ type: "START", title: "Assessment · Caching" });
  assessmentActor.send({ type: "QUESTIONS_READY" });
  assessmentActor.send({ type: "ANSWER_SUBMITTED" });
  assessmentActor.send({ type: "REVIEW_READY", accepted: false });
  assessmentActor.send({ type: "NEXT_ATTEMPT" });
  assessmentActor.send({ type: "ANSWER_SUBMITTED" });
  assessmentActor.send({ type: "REVIEW_READY", accepted: true });
  assessmentActor.send({ type: "NEXT_QUESTION" });
  assessmentActor.send({ type: "ANSWER_SUBMITTED" });
  assessmentActor.send({ type: "REVIEW_READY", accepted: false });
  assessmentActor.send({ type: "FINISH" });

  assert.equal(assessmentActor.getSnapshot().value, "completed");
  assert.equal(assessmentActor.getSnapshot().context.answeredQuestions, 2);
  assert.equal(assessmentActor.getSnapshot().context.acceptedQuestions, 1);
  assert.equal(assessmentActor.getSnapshot().context.attemptsUsed, 3);

  quizActor.stop();
  assessmentActor.stop();
});

test("challenge, exam, and scoreboard workflows finish cleanly", () => {
  const challengeActor = createActor(challengeSessionWorkflowMachine);
  challengeActor.start();
  challengeActor.send({ type: "START", title: "Challenge · LRU Cache" });
  challengeActor.send({ type: "PROMPT_READY" });
  challengeActor.send({ type: "SOLUTION_SUBMITTED" });
  challengeActor.send({ type: "REVIEW_READY", reviewMode: "ai" });
  challengeActor.send({ type: "CONTINUE" });

  assert.equal(challengeActor.getSnapshot().value, "completed");
  assert.equal(challengeActor.getSnapshot().context.reviewMode, "ai");

  const examActor = createActor(examSessionWorkflowMachine);
  examActor.start();
  examActor.send({ type: "START", title: "Exam · Standard" });
  examActor.send({ type: "PRESET_SELECTED" });
  examActor.send({ type: "EXAM_READY" });
  examActor.send({ type: "ITEM_COMPLETED" });
  examActor.send({ type: "NEXT_ITEM" });
  examActor.send({ type: "ITEM_COMPLETED" });
  examActor.send({ type: "FINISH" });

  assert.equal(examActor.getSnapshot().value, "completed");
  assert.equal(examActor.getSnapshot().context.completedItems, 2);

  const scoreboardActor = createActor(scoreboardSessionWorkflowMachine);
  scoreboardActor.start();
  scoreboardActor.send({ type: "START", title: "Scoreboard · Graphs" });
  scoreboardActor.send({ type: "ENTRY_READY" });
  scoreboardActor.send({ type: "OPEN_ASSISTANT" });
  scoreboardActor.send({ type: "ASSISTANT_DONE" });

  assert.equal(scoreboardActor.getSnapshot().value, "completed");

  challengeActor.stop();
  examActor.stop();
  scoreboardActor.stop();
});
