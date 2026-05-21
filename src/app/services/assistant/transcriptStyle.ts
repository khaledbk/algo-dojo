const ANSI_RESET = "\u001b[0m";
const ANSI_BOLD = "\u001b[1m";
const ANSI_CYAN = "\u001b[36m";
const ANSI_YELLOW = "\u001b[33m";
const ANSI_MAGENTA = "\u001b[35m";

const SOURCE_TAG_PATTERN = /\[source:[a-z0-9-]+\]/gi;

const wrapAnsi = (value: string, color: string): string => {
  return `${ANSI_BOLD}${color}${value}${ANSI_RESET}`;
};

export const highlightAssistantSources = (value: string): string => {
  return value.replace(SOURCE_TAG_PATTERN, (match) => {
    return wrapAnsi(match, ANSI_MAGENTA);
  });
};

export const formatCandidateTranscriptLine = (value: string): string => {
  return `${wrapAnsi("[candidate]:", ANSI_YELLOW)} ${highlightAssistantSources(value)}`;
};

export const formatAssistantTranscriptLine = (value: string): string => {
  return `${wrapAnsi("[ai-assistant]:", ANSI_CYAN)} ${highlightAssistantSources(value)}`;
};
