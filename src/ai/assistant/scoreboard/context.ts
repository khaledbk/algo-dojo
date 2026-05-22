import type { DashboardSideMetrics } from "@/app/dashboard/types";
import { QUIZ_MIXED_EXAM_KEY } from "@/app/constants/quiz";
import {
  loadAllChallengeManifests,
  loadChallengeFromManifest,
} from "@/challenges/registry";
import { loadContentRepository } from "@/content/repository";
import type { AiSessionContextPacket } from "@/ai/session/types";
import type { ScoreboardItemSummary } from "@/app/services/scoreboard/types";
import {
  SCOREBOARD_ASSISTANT_MAX_TOTAL_CHARS,
  collectLatestEntries,
  pushLessonSections,
  pushSideMetricsSection,
  resolvePassedTone,
} from "@/ai/assistant/scoreboard/sections";
import {
  buildAssessmentQuestionPreviews,
  buildFallbackEntryPreviews,
  buildQuizQuestionPreviews,
  pushAssessmentQuestions,
  pushQuizQuestions,
} from "@/ai/assistant/scoreboard/questionSections";
import {
  pushChallengeSections,
  pushExamSections,
  resolveExamChildRun,
  resolveExamRefs,
  resolveMixedExamQuestionsForExam,
} from "@/ai/assistant/scoreboard/examSections";
import type {
  ScoreboardDetailQuestionPreview,
  SectionBucket,
} from "@/ai/assistant/scoreboard/types";

export type { ScoreboardDetailQuestionPreview } from "@/ai/assistant/scoreboard/types";

const selectQuestionsByLatestEntries = (options: {
  itemSummary: ScoreboardItemSummary;
  quizModules: ReturnType<typeof loadContentRepository>["quizModules"];
}) => {
  const latestEntries = collectLatestEntries(options.itemSummary.latestRun);
  const questionMap = new Map(
    options.quizModules.flatMap((module) => {
      return module.questions.map(
        (question) => [question.id, question] as const,
      );
    }),
  );
  const selectedQuestions = Array.from(latestEntries.keys()).flatMap(
    (questionId) => {
      const question = questionMap.get(questionId);
      return question === undefined ? [] : [question];
    },
  );

  return { latestEntries, selectedQuestions };
};

export const loadScoreboardDetailQuestionPreviews = async (
  itemSummary: ScoreboardItemSummary,
): Promise<ScoreboardDetailQuestionPreview[]> => {
  const repository = loadContentRepository();
  const challengeManifests = loadAllChallengeManifests();

  if (itemSummary.mode === "quiz") {
    const latestEntries = collectLatestEntries(itemSummary.latestRun);

    if (itemSummary.itemId === QUIZ_MIXED_EXAM_KEY) {
      return buildQuizQuestionPreviews({
        questions: selectQuestionsByLatestEntries({
          itemSummary,
          quizModules: repository.quizModules,
        }).selectedQuestions,
        latestEntries,
      });
    }

    const module = repository.quizModules.find((entry) => {
      return entry.moduleKey === itemSummary.itemId;
    });

    if (module !== undefined) {
      return buildQuizQuestionPreviews({
        questions: module.questions,
        latestEntries,
      });
    }
  }

  if (itemSummary.mode === "assessment") {
    const module = repository.assessmentModules.find((entry) => {
      return entry.moduleKey === itemSummary.itemId;
    });

    if (module !== undefined) {
      return buildAssessmentQuestionPreviews({
        module,
        latestEntries: collectLatestEntries(itemSummary.latestRun),
      });
    }
  }

  if (itemSummary.mode === "challenge") {
    const manifest = challengeManifests.find((entry) => {
      return entry.key === itemSummary.itemId;
    });

    if (manifest !== undefined) {
      const spec = await loadChallengeFromManifest(manifest);
      return [
        {
          text: spec.problem,
          statusTone: resolvePassedTone(itemSummary.latestRun?.passed),
        },
      ];
    }
  }

  if (itemSummary.mode === "exam") {
    const refs = resolveExamRefs({
      itemSummary,
      quizModules: repository.quizModules,
      assessmentModules: repository.assessmentModules,
      challengeManifests,
    });

    if (refs.length === 0) {
      return buildFallbackEntryPreviews(
        itemSummary.latestRun?.detailSections.flatMap((section) => {
          return section.entries;
        }) ?? [],
      );
    }

    const previews: ScoreboardDetailQuestionPreview[] = [];

    for (const ref of refs) {
      if (ref.kind === "quiz") {
        const latestEntries = collectLatestEntries(
          resolveExamChildRun({
            mode: "quiz",
            itemId: ref.itemId,
            examItemId: itemSummary.itemId,
          }),
        );

        if (ref.itemId === QUIZ_MIXED_EXAM_KEY) {
          previews.push(
            ...buildQuizQuestionPreviews({
              questions: resolveMixedExamQuestionsForExam({
                examItemId: itemSummary.itemId,
                quizModules: repository.quizModules,
              }),
              latestEntries,
              contextLabel: ref.label,
            }),
          );
          continue;
        }

        const module = repository.quizModules.find((entry) => {
          return entry.moduleKey === ref.itemId;
        });

        if (module !== undefined) {
          previews.push(
            ...buildQuizQuestionPreviews({
              questions: module.questions,
              latestEntries,
              contextLabel: ref.label,
            }),
          );
        }

        continue;
      }

      if (ref.kind === "assessment") {
        const module = repository.assessmentModules.find((entry) => {
          return entry.moduleKey === ref.itemId;
        });

        if (module !== undefined) {
          previews.push(
            ...buildAssessmentQuestionPreviews({
              module,
              latestEntries: collectLatestEntries(
                resolveExamChildRun({
                  mode: "assessment",
                  itemId: ref.itemId,
                  examItemId: itemSummary.itemId,
                }),
              ),
              contextLabel: ref.label,
            }),
          );
        }

        continue;
      }

      const manifest = challengeManifests.find((entry) => {
        return entry.key === ref.itemId;
      });

      if (manifest !== undefined) {
        const spec = await loadChallengeFromManifest(manifest);
        previews.push({
          text: `${ref.label} - ${spec.problem}`,
          statusTone: resolvePassedTone(
            resolveExamChildRun({
              mode: "challenge",
              itemId: ref.itemId,
              examItemId: itemSummary.itemId,
            })?.passed,
          ),
        });
      }
    }

    return previews;
  }

  return [];
};

export const buildScoreboardAssistantContextPacket = async (options: {
  itemSummary: ScoreboardItemSummary;
  lessonLines: string[];
  sideMetrics: DashboardSideMetrics | null;
  sessionKey: string;
  title: string;
}): Promise<AiSessionContextPacket> => {
  const sections: SectionBucket[] = [];
  const usedIds = new Set<string>();
  const repository = loadContentRepository();
  const challengeManifests = loadAllChallengeManifests();

  pushLessonSections({
    lessonLines: options.lessonLines,
    sections,
    usedIds,
  });
  pushSideMetricsSection({
    sideMetrics: options.sideMetrics,
    sections,
    usedIds,
  });

  if (options.itemSummary.mode === "quiz") {
    if (options.itemSummary.itemId === QUIZ_MIXED_EXAM_KEY) {
      const { latestEntries, selectedQuestions } =
        selectQuestionsByLatestEntries({
          itemSummary: options.itemSummary,
          quizModules: repository.quizModules,
        });

      pushQuizQuestions({
        sections,
        usedIds,
        titlePrefix: options.itemSummary.label,
        idPrefix: "quiz-mixed",
        topicLabel: options.itemSummary.topicLabel,
        description:
          options.itemSummary.details ??
          "Randomized quiz sample across authored modules.",
        questions: selectedQuestions,
        latestEntries,
      });
    } else {
      const module = repository.quizModules.find((item) => {
        return item.moduleKey === options.itemSummary.itemId;
      });

      if (module !== undefined) {
        pushQuizQuestions({
          sections,
          usedIds,
          titlePrefix: module.moduleLabel,
          idPrefix: `quiz-${module.moduleKey}`,
          topicLabel: module.topic,
          description: module.description,
          questions: module.questions,
          latestEntries: collectLatestEntries(options.itemSummary.latestRun),
        });
      }
    }
  }

  if (options.itemSummary.mode === "assessment") {
    const module = repository.assessmentModules.find((item) => {
      return item.moduleKey === options.itemSummary.itemId;
    });

    if (module !== undefined) {
      pushAssessmentQuestions({
        sections,
        usedIds,
        titlePrefix: module.moduleLabel,
        idPrefix: `assessment-${module.moduleKey}`,
        module,
        latestEntries: collectLatestEntries(options.itemSummary.latestRun),
      });
    }
  }

  if (options.itemSummary.mode === "challenge") {
    const manifest = challengeManifests.find((item) => {
      return item.key === options.itemSummary.itemId;
    });

    if (manifest !== undefined) {
      await pushChallengeSections({
        sections,
        usedIds,
        titlePrefix: manifest.title,
        idPrefix: `challenge-${manifest.key}`,
        manifest,
      });
    }
  }

  if (options.itemSummary.mode === "exam") {
    await pushExamSections({
      sections,
      usedIds,
      itemSummary: options.itemSummary,
      quizModules: repository.quizModules,
      assessmentModules: repository.assessmentModules,
      challengeManifests,
    });
  }

  let totalChars = 0;
  const boundedSections = sections.filter((section) => {
    totalChars += section.text.length;
    return totalChars <= SCOREBOARD_ASSISTANT_MAX_TOTAL_CHARS;
  });

  return {
    sessionKey: options.sessionKey,
    title: options.title,
    sections:
      boundedSections.length > 0 ? boundedSections : sections.slice(0, 1),
  };
};
