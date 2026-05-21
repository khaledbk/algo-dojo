/**
 * Section identifiers shared between the discover script and the runtime.
 * Order here drives the splash + menu order.
 */

export const SECTIONS = [
  "measured",
  "practice",
  "data-structures",
  "patterns",
  "quiz",
  "assessment",
  "challenges",
  "exams",
] as const;

export type SectionName = (typeof SECTIONS)[number];

/** Display label for the splash section log. */
export const SECTION_LABEL: Record<SectionName, string> = {
  measured: "measured",
  practice: "practice",
  "data-structures": "data-structures",
  patterns: "patterns",
  quiz: "knowledge·quiz",
  assessment: "knowledge·assessment",
  challenges: "challenges",
  exams: "exams",
};
