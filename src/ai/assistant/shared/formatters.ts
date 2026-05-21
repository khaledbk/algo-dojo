import type { AiSessionContextPacket, AiSessionTurn } from "@/ai/session/types";

export const formatSections = (
  contextPacket: AiSessionContextPacket,
): string => {
  return contextPacket.sections
    .map((section) => {
      return [
        `<section id="${section.id}" title="${section.title}">`,
        section.text,
        "</section>",
      ].join("\n");
    })
    .join("\n\n");
};

export const formatHistory = (history: AiSessionTurn[]): string => {
  if (history.length === 0) {
    return "(none)";
  }

  return history
    .slice(-6)
    .map((turn) => `${turn.speaker}: ${turn.text}`)
    .join("\n");
};
