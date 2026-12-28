export const QUIZ_LEVELS = ["easy", "mid", "hard"] as const;

export const QUIZ_MIXED_EXAM_KEY = "quiz-mixed-test";

export const QUIZ_SETTINGS = {
  batchSize: 10,
  mixedExamSize: 30,
  maxRecentEvents: 5,
  mixedExamPassingRatio: 0.7,
  initialDashboardDelayMs: 700,
  finalDashboardDelayMs: 1200,
} as const;

export const QUIZ_TARGET_DISTRIBUTION = {
  standard: { easy: 4, mid: 4, hard: 2 },
  mixedExam: { easy: 10, mid: 10, hard: 10 },
} as const;

export const QUIZ_COPY = {
  stageLabel: "QCM",
  quitSessionLabel: "Quit this session",
  mixedExamLabel: "Mixed Test (up to 30 questions)",
  mixedExamTitle: "Mixed QCM Test",
  sessionSummaryTitle: "Session summary",
  answeredLabel: "Answered",
  accuracyLabel: "Accuracy",
  needToPassLabel: "Need to pass",
} as const;

export const formatLoadedQuestions = (count: number): string => {
  return `Loaded ${count} questions for this session.`;
};

export const formatPassingScoreNotice = (score: number): string => {
  return `Passing score set to ${score}.`;
};

export const formatCorrectEvent = (
  questionNumber: number,
  score: number,
): string => {
  return `Q${questionNumber}: correct for +${score} points.`;
};

export const formatCorrectScoreMessage = (score: number): string => {
  return `Correct. +${score} points.`;
};

export const formatMissedEvent = (
  questionNumber: number,
  answerId: string,
): string => {
  return `Q${questionNumber}: missed. Review ${answerId}.`;
};

export const formatMissedAnswerMessage = (label: string): string => {
  const ending = /[.!?]$/.test(label) ? "" : ".";
  return `Not quite. The correct answer was: ${label}${ending}`;
};

export const formatPassingScoreText = (score: number): string => {
  return `Passing score: ${score}`;
};

export const formatPassStatus = (threshold: number): string => {
  return `Status: pass (threshold ${threshold})`;
};

export const formatBelowThresholdStatus = (threshold: number): string => {
  return `Status: below threshold ${threshold}`;
};

export const formatAnsweredQuestions = (
  answered: number,
  total: number,
): string => {
  return `Answered questions: ${answered} / ${total}`;
};

export const formatSessionCompletionNotice = (passed: boolean): string => {
  return passed
    ? "Session finished above the pass line."
    : "Session finished below the pass line.";
};
