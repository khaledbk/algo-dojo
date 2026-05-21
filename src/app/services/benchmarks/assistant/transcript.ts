import {
  formatAssistantTranscriptLine,
  formatCandidateTranscriptLine,
} from "@/app/services/assistant/transcriptStyle";

const THINKING_LABELS = [
  "Thinking...",
  "Reasoning...",
  "Crafting answer...",
  "Checking context...",
] as const;

export type BenchmarkAssistantTranscriptTurn = {
  candidate: string;
  answer: string;
};

export type BenchmarkAssistantPendingTurn = {
  candidate: string;
  answer: string;
  statusLabel: string;
};

export const BENCHMARK_ASSISTANT_SECTION_ID = "benchmark-ai-assistant";

export const buildBenchmarkAssistantSection = (options: {
  turns: BenchmarkAssistantTranscriptTurn[];
  pendingTurn?: BenchmarkAssistantPendingTurn;
}): string[] => {
  if (options.turns.length === 0 && options.pendingTurn === undefined) {
    return [];
  }

  const lines = ["", "── Ai Assistant ──"];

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
