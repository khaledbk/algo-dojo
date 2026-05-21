export const PLAYGROUND_COPY = {
  backToDemoMenuLabel: "Back to demo menu",
  defaultTranscriptLines: ["Preparing benchmark..."],
  resultsReady:
    "Result ready. Ask the AI assistant below, or press Enter on an empty prompt to continue.",
} as const;

export const formatIntegerPromptError = (min: number, max: number): string => {
  return `Enter an integer between ${min} and ${max}, or type b to go back.\n`;
};
