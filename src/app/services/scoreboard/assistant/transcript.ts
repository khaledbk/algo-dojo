import chalk from "chalk";
import {
  formatAssistantTranscriptLine,
  formatCandidateTranscriptLine,
} from "@/app/services/assistant/transcriptStyle";

const THINKING_LABELS = [
  "Thinking...",
  "Reasoning...",
  "Checking saved context...",
  "Crafting answer...",
] as const;

const INTRO_COPY =
  "Ask about a missed question, a correct answer, an assessment reference answer, a challenge verdict, or an exam item from this scoreboard.";

export type ScoreboardAssistantTranscriptTurn = {
  candidate: string;
  answer: string;
};

export type ScoreboardAssistantPendingTurn = {
  candidate: string;
  answer: string;
  statusLabel: string;
};

export const SCOREBOARD_ASSISTANT_SECTION_ID = "scoreboard-ai-assistant";

export const buildScoreboardAssistantSection = (options: {
  turns: ScoreboardAssistantTranscriptTurn[];
  pendingTurn?: ScoreboardAssistantPendingTurn;
}): string[] => {
  if (options.turns.length === 0 && options.pendingTurn === undefined) {
    return [];
  }

  const lines = [
    "",
    "── Ai Assistant ──",
    formatAssistantTranscriptLine(INTRO_COPY),
    chalk.gray(
      "Answers stay grounded in the saved run plus the loaded source content for this item.",
    ),
  ];

  for (const turn of options.turns) {
    lines.push(
      "",
      formatCandidateTranscriptLine(turn.candidate),
      formatAssistantTranscriptLine(turn.answer),
    );
  }

  if (options.pendingTurn !== undefined) {
    lines.push(
      "",
      formatCandidateTranscriptLine(options.pendingTurn.candidate),
      options.pendingTurn.answer.length > 0
        ? formatAssistantTranscriptLine(options.pendingTurn.answer)
        : formatAssistantTranscriptLine(options.pendingTurn.statusLabel),
    );
  }

  return lines;
};

export const createThinkingLabelRotator = (onTick: (label: string) => void) => {
  let index = 0;
  onTick(THINKING_LABELS[index]);

  const timer = setInterval(() => {
    index = (index + 1) % THINKING_LABELS.length;
    onTick(THINKING_LABELS[index]);
  }, 420);

  return () => {
    clearInterval(timer);
  };
};
