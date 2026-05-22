import { QUIZ_MIXED_EXAM_KEY } from "@/app/constants/quiz";
import { getScoreboardRuntime } from "@/app/services/scoreboard/runtime";
import type {
  ScoreboardItemSummary,
  ScoreboardSessionRecord,
} from "@/app/services/scoreboard/types";
import { SCOREBOARD_MODE_LABEL } from "@/app/services/scoreboard/types";
import {
  collectLatestEntries,
  pushSection,
} from "@/ai/assistant/scoreboard/sections";
import {
  pushAssessmentQuestions,
  pushQuizQuestions,
} from "@/ai/assistant/scoreboard/questionSections";
import type {
  ExamSourceRef,
  SectionBucket,
} from "@/ai/assistant/scoreboard/types";
import type { ChallengeManifest } from "@/challenges/registry";
import { loadChallengeFromManifest } from "@/challenges/registry";
import type {
  AssessmentModule,
  QuizModule,
  QuizQuestion,
} from "@/content/types";

export const pushChallengeSections = async (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
  titlePrefix: string;
  idPrefix: string;
  manifest: ChallengeManifest;
}): Promise<void> => {
  const spec = await loadChallengeFromManifest(options.manifest);

  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-overview`,
    title: `${options.titlePrefix} overview`,
    lines: [
      `Mode: ${SCOREBOARD_MODE_LABEL.challenge}`,
      `Category: ${spec.category}`,
      `Language: ${spec.language}`,
      `Test count: ${spec.tests.length}`,
      `Rubric count: ${spec.rubric.length}`,
    ],
  });
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-problem`,
    title: `${options.titlePrefix} · Problem`,
    lines: [spec.problem],
  });
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-rubric`,
    title: `${options.titlePrefix} · Rubric`,
    lines: spec.rubric.map((item) => `- ${item}`),
  });
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-tests`,
    title: `${options.titlePrefix} · Tests`,
    lines: spec.tests.flatMap((test, index) => {
      return [
        ...(index === 0 ? [] : [""]),
        `${test.id} — ${test.description}`,
        `Input: ${test.input}`,
        `Expected: ${test.expected}`,
      ];
    }),
  });
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-reference-solution`,
    title: `${options.titlePrefix} · Reference solution`,
    lines: [`Language: ${spec.language}`, "", spec.reference],
  });
};

const parseExamContextRef = (
  value: string | undefined,
): Pick<ExamSourceRef, "kind" | "itemId"> | null => {
  if (value === undefined) {
    return null;
  }

  const match = value.match(/^(quiz|assessment|challenge):(.+)$/);

  if (match === null) {
    return null;
  }

  return {
    kind: match[1] as ExamSourceRef["kind"],
    itemId: match[2],
  };
};

export const resolveExamRefs = (options: {
  itemSummary: ScoreboardItemSummary;
  quizModules: QuizModule[];
  assessmentModules: AssessmentModule[];
  challengeManifests: ChallengeManifest[];
}): ExamSourceRef[] => {
  const refs: ExamSourceRef[] = [];
  const seen = new Set<string>();
  const latestEntries =
    options.itemSummary.latestRun?.detailSections.flatMap(
      (section) => section.entries,
    ) ?? [];

  for (const [index, entry] of latestEntries.entries()) {
    const parsedRef = parseExamContextRef(entry.contextRef);
    let kind = parsedRef?.kind;
    let itemId = parsedRef?.itemId;

    if (kind === undefined) {
      const noteKind = entry.note?.trim();
      if (
        noteKind === "quiz" ||
        noteKind === "assessment" ||
        noteKind === "challenge"
      ) {
        kind = noteKind;
      }
    }

    if (kind !== undefined && itemId === undefined) {
      if (kind === "quiz") {
        itemId =
          options.quizModules.find(
            (module) => module.moduleLabel === entry.label,
          )?.moduleKey ??
          (entry.label === QUIZ_MIXED_EXAM_KEY
            ? QUIZ_MIXED_EXAM_KEY
            : undefined);
      }

      if (kind === "assessment") {
        const normalizedLabel = entry.label.replace(
          / Assessment Questions$/,
          "",
        );
        itemId = options.assessmentModules.find((module) => {
          return module.moduleLabel === normalizedLabel;
        })?.moduleKey;
      }

      if (kind === "challenge") {
        itemId = options.challengeManifests.find((manifest) => {
          return manifest.title === entry.label;
        })?.key;
      }
    }

    if (kind === undefined || itemId === undefined) {
      continue;
    }

    const key = `${kind}:${itemId}`;
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    refs.push({
      kind,
      itemId,
      label: entry.label,
      index: index + 1,
    });
  }

  return refs;
};

export const resolveExamChildRun = (options: {
  mode: "quiz" | "assessment" | "challenge";
  itemId: string;
  examItemId: string;
}): ScoreboardSessionRecord | undefined => {
  const runtimeSummary = getScoreboardRuntime()?.getSummary();
  const childSummary = runtimeSummary?.modes[options.mode].items.find(
    (item) => {
      return item.itemId === options.itemId;
    },
  );

  return [...(childSummary?.sessions ?? [])].reverse().find((session) => {
    return (
      session.origin.kind === "exam" &&
      session.origin.itemId === options.examItemId
    );
  });
};

export const resolveMixedExamQuestionsForExam = (options: {
  examItemId: string;
  quizModules: QuizModule[];
}): QuizQuestion[] => {
  const latestRun = resolveExamChildRun({
    mode: "quiz",
    itemId: QUIZ_MIXED_EXAM_KEY,
    examItemId: options.examItemId,
  });

  if (latestRun === undefined) {
    return [];
  }

  const questionIds = latestRun.detailSections.flatMap((section) => {
    return section.entries.map((entry) => entry.id);
  });
  const questionMap = new Map(
    options.quizModules.flatMap((module) => {
      return module.questions.map(
        (question) => [question.id, question] as const,
      );
    }),
  );

  return questionIds.flatMap((questionId) => {
    const question = questionMap.get(questionId);
    return question === undefined ? [] : [question];
  });
};

export const pushExamSections = async (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
  itemSummary: ScoreboardItemSummary;
  quizModules: QuizModule[];
  assessmentModules: AssessmentModule[];
  challengeManifests: ChallengeManifest[];
}): Promise<void> => {
  const refs = resolveExamRefs({
    itemSummary: options.itemSummary,
    quizModules: options.quizModules,
    assessmentModules: options.assessmentModules,
    challengeManifests: options.challengeManifests,
  });

  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: "exam-overview",
    title: `${options.itemSummary.label} overview`,
    lines:
      refs.length === 0
        ? [
            "The latest saved exam run does not expose stable child item references.",
            "Use the saved exam breakdown sections above for item labels and completion status.",
          ]
        : refs.map((ref) => {
            return `Item ${ref.index}: ${ref.kind} · ${ref.label}`;
          }),
  });

  for (const ref of refs) {
    const titlePrefix = `Exam item ${ref.index} · ${ref.label}`;
    const idPrefix = `exam-item-${ref.index}-${ref.kind}`;

    if (ref.kind === "quiz") {
      const latestEntries = collectLatestEntries(
        resolveExamChildRun({
          mode: "quiz",
          itemId: ref.itemId,
          examItemId: options.itemSummary.itemId,
        }),
      );

      if (ref.itemId === QUIZ_MIXED_EXAM_KEY) {
        const questions = resolveMixedExamQuestionsForExam({
          examItemId: options.itemSummary.itemId,
          quizModules: options.quizModules,
        });

        if (questions.length === 0) {
          pushSection({
            sections: options.sections,
            usedIds: options.usedIds,
            id: `${idPrefix}-overview`,
            title: `${titlePrefix} overview`,
            lines: [
              "This mixed exam sampled quiz questions across multiple modules.",
              "The latest child quiz run could not be resolved back to exact source questions for this saved exam.",
            ],
          });
        } else {
          pushQuizQuestions({
            sections: options.sections,
            usedIds: options.usedIds,
            titlePrefix,
            idPrefix,
            topicLabel: "Cross-topic",
            description: "Randomized QCM run across multiple quiz modules.",
            questions,
            latestEntries,
          });
        }
        continue;
      }

      const module = options.quizModules.find(
        (item) => item.moduleKey === ref.itemId,
      );
      if (module !== undefined) {
        pushQuizQuestions({
          sections: options.sections,
          usedIds: options.usedIds,
          titlePrefix,
          idPrefix,
          topicLabel: module.topic,
          description: module.description,
          questions: module.questions,
          latestEntries,
        });
      }
      continue;
    }

    if (ref.kind === "assessment") {
      const module = options.assessmentModules.find(
        (item) => item.moduleKey === ref.itemId,
      );

      if (module !== undefined) {
        pushAssessmentQuestions({
          sections: options.sections,
          usedIds: options.usedIds,
          titlePrefix,
          idPrefix,
          module,
          latestEntries: collectLatestEntries(
            resolveExamChildRun({
              mode: "assessment",
              itemId: ref.itemId,
              examItemId: options.itemSummary.itemId,
            }),
          ),
        });
      }
      continue;
    }

    const manifest = options.challengeManifests.find(
      (item) => item.key === ref.itemId,
    );

    if (manifest !== undefined) {
      await pushChallengeSections({
        sections: options.sections,
        usedIds: options.usedIds,
        titlePrefix,
        idPrefix,
        manifest,
      });
    }
  }
};
