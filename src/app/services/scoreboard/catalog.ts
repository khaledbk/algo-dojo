import type { ChallengeManifest } from "@/challenges/registry";
import type { ContentRepository } from "@/content/types";
import {
  QUIZ_COPY,
  QUIZ_MIXED_EXAM_KEY,
  QUIZ_SETTINGS,
} from "@/app/constants/quiz";
import {
  SCOREBOARD_MODE,
  SCOREBOARD_MODE_LABEL,
  type ScoreboardCatalog,
} from "@/app/services/scoreboard/types";

type ExamPresetSummary = {
  key: string;
  label: string;
  details: string;
  quiz: number;
  assessment: number;
  challenges: number;
  timeBudgetMin: number;
};

export const buildScoreboardCatalog = (options: {
  repository: ContentRepository;
  challengeManifests: ChallengeManifest[];
  examPresets: ReadonlyArray<ExamPresetSummary>;
}): ScoreboardCatalog => {
  return {
    modes: {
      quiz: {
        label: SCOREBOARD_MODE_LABEL[SCOREBOARD_MODE.quiz],
        items: [
          {
            mode: SCOREBOARD_MODE.quiz,
            itemId: QUIZ_MIXED_EXAM_KEY,
            label: QUIZ_COPY.mixedExamTitle,
            topicLabel: "Cross-topic",
            unitLabel: "question",
            unitCount: QUIZ_SETTINGS.mixedExamSize,
            details: "Randomized QCM run across all quiz modules.",
          },
          ...options.repository.quizModules.map((module) => {
            return {
              mode: SCOREBOARD_MODE.quiz,
              itemId: module.moduleKey,
              label: module.moduleLabel,
              topicLabel: module.topic,
              unitLabel: "question",
              unitCount: module.questions.length,
              details: module.description,
            };
          }),
        ],
      },
      assessment: {
        label: SCOREBOARD_MODE_LABEL[SCOREBOARD_MODE.assessment],
        items: options.repository.assessmentModules.map((module) => {
          return {
            mode: SCOREBOARD_MODE.assessment,
            itemId: module.moduleKey,
            label: module.moduleLabel,
            topicLabel: module.topic,
            unitLabel: "question",
            unitCount: module.questions.length,
            details: module.description,
          };
        }),
      },
      challenge: {
        label: SCOREBOARD_MODE_LABEL[SCOREBOARD_MODE.challenge],
        items: options.challengeManifests.map((manifest) => {
          return {
            mode: SCOREBOARD_MODE.challenge,
            itemId: manifest.key,
            label: manifest.title,
            topicLabel: manifest.category,
            unitLabel: "test",
            unitCount: manifest.tests.length,
            details: `${manifest.language} · ${manifest.tests.length} tests`,
          };
        }),
      },
      exam: {
        label: SCOREBOARD_MODE_LABEL[SCOREBOARD_MODE.exam],
        items: options.examPresets.map((preset) => {
          return {
            mode: SCOREBOARD_MODE.exam,
            itemId: preset.key,
            label: preset.label,
            topicLabel: "Presets",
            unitLabel: "item",
            unitCount: preset.quiz + preset.assessment + preset.challenges,
            details: `${preset.details} · soft budget ${preset.timeBudgetMin} min`,
          };
        }),
      },
    },
  };
};
