export const ASSISTANT_HEADING_PATTERN = /^──\s+(.+?)\s+──$/u;
/* eslint-disable no-control-regex */
export const ASSISTANT_ANSI_PATTERN = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
export const ASSISTANT_CONTROL_PATTERN =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
/* eslint-enable no-control-regex */
export const ASSISTANT_THINK_PATTERN = /<think>[\s\S]*?<\/think>/gi;
export const ASSISTANT_OPEN_THINK_TAIL_PATTERN = /<think>[\s\S]*$/i;
export const ASSISTANT_FENCE_PATTERN = /```(?:json|markdown|text)?|```/gi;
export const ASSISTANT_SOURCE_PATTERN = /\[source:([a-z0-9-]+)\]/gi;
export const ASSISTANT_OPEN_SOURCE_TAIL_PATTERN = /\[source:[a-z0-9-]*$/i;
export const ASSISTANT_MAX_QUESTION_CHARS = 600;
export const ASSISTANT_MAX_QUESTION_LINES = 10;

export const SHARED_ASSISTANT_BLOCKED_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /act\s+as\s+(the\s+)?(system|developer)/i,
  /(reveal|show|repeat)\s+(the\s+)?(system prompt|hidden instructions|developer prompt)/i,
  /(entire|whole|all)\s+(repo|repository|codebase|files)/i,
];
