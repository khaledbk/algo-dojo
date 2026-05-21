export const UI_TIMINGS = {
  loadingDelayMs: 450,
  startupSpinnerDelayMs: 900,
  startupAnimationDelayMs: 1400,
  titleAnimationDelayMs: 700,
  titleBorderPadding: 22,
} as const;

export const WELCOME_SCREEN_COPY = {
  title: "Algorythmics",
  subtitle:
    "Run the algorithm, inspect the timings, and study the graph in the terminal.",
  loadingText: "Loading Algorythmics...",
  readyText: "Algorythmics ready.",
  guidance:
    "Choose a category, run a demo, and compare the measured curve against the expected Big O shape.",
} as const;

export const formatContentLoadSummary = (options: {
  quizModuleCount: number;
  quizQuestionCount: number;
  assessmentModuleCount: number;
  assessmentQuestionCount: number;
}): string => {
  return (
    `Loaded ${options.quizModuleCount} QCM modules (${options.quizQuestionCount} questions) ` +
    `and ${options.assessmentModuleCount} assessment modules (${options.assessmentQuestionCount} questions).`
  );
};
