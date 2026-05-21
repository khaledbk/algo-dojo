import { runScoreboardEntry } from "@/app/flows/scoreboard";
import {
  buildScoreboardTopicDetailsRows,
  buildScoreboardTopicDescription,
  buildScoreboardTopicProgressText,
} from "@/app/services/scoreboard/presentation";
import {
  SCOREBOARD_MODE,
  SCOREBOARD_MODE_LABEL,
  type ScoreboardSummary,
} from "@/app/services/scoreboard/types";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";

const SCOREBOARD_MODE_ORDER = [
  SCOREBOARD_MODE.quiz,
  SCOREBOARD_MODE.assessment,
  SCOREBOARD_MODE.challenge,
  SCOREBOARD_MODE.exam,
] as const;

export const buildScoreboardTopics = (summary: ScoreboardSummary): Topic[] => {
  return SCOREBOARD_MODE_ORDER.flatMap((mode) => {
    return summary.modes[mode].items.map((item) => {
      return {
        key: `scoreboard-${mode}-${item.itemId}`,
        label: item.label,
        group: TOPIC_GROUP.scoreboard,
        category: SCOREBOARD_MODE_LABEL[mode],
        description: buildScoreboardTopicDescription(item),
        detailsRows: buildScoreboardTopicDetailsRows(item),
        hint: buildScoreboardTopicProgressText(item),
        modes: [
          {
            mode: LEARNING_MODE.scoreboard,
            hint: `${item.totalRuns} stored run${item.totalRuns === 1 ? "" : "s"}`,
            run: (context) =>
              runScoreboardEntry(context, {
                mode,
                itemId: item.itemId,
              }),
          },
        ],
      };
    });
  });
};
