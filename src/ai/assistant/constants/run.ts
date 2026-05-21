import { SHARED_ASSISTANT_BLOCKED_PATTERNS } from "@/ai/assistant/constants/shared";

export const RUN_ASSISTANT_MAX_SECTION_CHARS = 2800;
export const RUN_ASSISTANT_MAX_TOTAL_CHARS = 14000;
export const RUN_ASSISTANT_BLOCKED_PATTERNS = [
  ...SHARED_ASSISTANT_BLOCKED_PATTERNS,
  /(run|execute|modify|rewrite)\s+(the\s+)?code/i,
];
