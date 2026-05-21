import type { DashboardSideMetrics } from "@/app/dashboard/types";
import { QUIZ_MIXED_EXAM_KEY } from "@/app/constants/quiz";
import { getScoreboardRuntime } from "@/app/services/scoreboard/runtime";
import {
  SCOREBOARD_MODE_LABEL,
  type ScoreboardDetailEntry,
  type ScoreboardItemSummary,
  type ScoreboardSessionRecord,
} from "@/app/services/scoreboard/types";
import type { ChallengeManifest } from "@/challenges/registry";
import {
  loadAllChallengeManifests,
  loadChallengeFromManifest,
} from "@/challenges/registry";
import { loadContentRepository } from "@/content/repository";
import type {
  QuizModule,
  QuizQuestion,
  AssessmentModule,
} from "@/content/types";
import type { AiSessionContextPacket } from "@/ai/session/types";
import {
  SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS,
  SCOREBOARD_ASSISTANT_MAX_TOTAL_CHARS,
} from "@/ai/assistant/constants/scoreboard";
import {
  ASSISTANT_ANSI_PATTERN,
  ASSISTANT_HEADING_PATTERN,
} from "@/ai/assistant/constants/shared";

type SectionBucket = {
  id: string;
  title: string;
  text: string;
  citable: true;
  quoteable: true;
};

type ExamSourceRef = {
  kind: "quiz" | "assessment" | "challenge";
  itemId: string;
  label: string;
  index: number;
};

export type ScoreboardDetailQuestionPreview = {
  text: string;
  statusTone?: "green" | "red";
};

const toSectionId = (value: string): string => {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized.length > 0 ? normalized : "overview";
};

const sanitizeLine = (value: string): string => {
  return value.replace(ASSISTANT_ANSI_PATTERN, "").replace(/\r/g, "");
};

const trimSectionText = (value: string): string => {
  if (value.length <= SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS) {
    return value;
  }

  return `${value.slice(0, SCOREBOARD_ASSISTANT_MAX_SECTION_CHARS - 1).trimEnd()}…`;
};

const pushSection = (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
  id: string;
  title: string;
  lines: string[];
}): void => {
  const text = trimSectionText(
    options.lines
      .map((line) => sanitizeLine(line))
      .join("\n")
      .trim(),
  );

  if (text.length === 0) {
    return;
  }

  let sectionId = toSectionId(options.id);
  let suffix = 2;
  while (options.usedIds.has(sectionId)) {
    sectionId = `${toSectionId(options.id)}-${suffix}`;
    suffix += 1;
  }

  options.usedIds.add(sectionId);
  options.sections.push({
    id: sectionId,
    title: options.title,
    text,
    citable: true,
    quoteable: true,
  });
};

const pushLessonSections = (options: {
  lessonLines: string[];
  sections: SectionBucket[];
  usedIds: Set<string>;
}): void => {
  let currentTitle = "Overview";
  let currentId = "overview";
  let currentLines: string[] = [];

  const flush = (): void => {
    pushSection({
      sections: options.sections,
      usedIds: options.usedIds,
      id: currentId,
      title: currentTitle,
      lines: currentLines,
    });
  };

  for (const line of options.lessonLines) {
    const normalizedLine = sanitizeLine(line);
    const heading = normalizedLine.match(ASSISTANT_HEADING_PATTERN);

    if (heading !== null) {
      flush();
      currentTitle = heading[1].trim();
      currentId = toSectionId(currentTitle);
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  flush();
};

const pushSideMetricsSection = (options: {
  sideMetrics: DashboardSideMetrics | null;
  sections: SectionBucket[];
  usedIds: Set<string>;
}): void => {
  if (options.sideMetrics === null) {
    return;
  }

  const lines = [
    `Title: ${options.sideMetrics.title}`,
    ...(options.sideMetrics.stageLabel === undefined
      ? []
      : [`Stage: ${options.sideMetrics.stageLabel}`]),
    ...(options.sideMetrics.progressPercent === undefined
      ? []
      : [`Progress: ${options.sideMetrics.progressPercent}%`]),
    ...(options.sideMetrics.primaryMetricLabel === undefined ||
    options.sideMetrics.primaryMetricPercent === undefined
      ? []
      : [
          `${options.sideMetrics.primaryMetricLabel}: ${options.sideMetrics.primaryMetricPercent}%`,
        ]),
    "",
    ...options.sideMetrics.rows.map(([label, value]) => `${label}: ${value}`),
  ];

  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: "scoreboard-details",
    title: "Scoreboard details",
    lines,
  });
};

const collectLatestEntries = (
  session: ScoreboardSessionRecord | undefined,
): Map<string, ScoreboardDetailEntry> => {
  const entries = new Map<string, ScoreboardDetailEntry>();

  for (const section of session?.detailSections ?? []) {
    for (const entry of section.entries) {
      entries.set(entry.id, entry);
    }
  }

  return entries;
};

const buildLatestResultLine = (
  entry: ScoreboardDetailEntry | undefined,
): string | undefined => {
  if (entry === undefined) {
    return undefined;
  }

  return [
    `Latest saved result: ${entry.status.replaceAll("-", " ")}`,
    `Score: ${entry.earnedScore}/${entry.possibleScore}`,
    entry.note === undefined ? undefined : `Note: ${entry.note}`,
  ]
    .filter((line): line is string => line !== undefined)
    .join(" · ");
};

const resolveQuestionStatusTone = (
  entry: ScoreboardDetailEntry | undefined,
): ScoreboardDetailQuestionPreview["statusTone"] => {
  switch (entry?.status) {
    case "correct":
    case "accepted":
    case "completed":
    case "covered":
    case "passed":
      return "green";
    case "missed":
    case "blocked":
    case "missing":
    case "failed":
    case "stopped":
      return "red";
    default:
      return undefined;
  }
};

const resolvePassedTone = (
  passed: boolean | null | undefined,
): ScoreboardDetailQuestionPreview["statusTone"] => {
  if (passed === true) {
    return "green";
  }

  if (passed === false) {
    return "red";
  }

  return undefined;
};

const buildQuizQuestionPreviews = (options: {
  questions: QuizQuestion[];
  latestEntries: Map<string, ScoreboardDetailEntry>;
  contextLabel?: string;
}): ScoreboardDetailQuestionPreview[] => {
  return options.questions.map((question) => {
    return {
      text:
        options.contextLabel === undefined
          ? question.prompt
          : `${options.contextLabel} - ${question.prompt}`,
      statusTone: resolveQuestionStatusTone(
        options.latestEntries.get(question.id),
      ),
    };
  });
};

const buildAssessmentQuestionPreviews = (options: {
  module: AssessmentModule;
  latestEntries: Map<string, ScoreboardDetailEntry>;
  contextLabel?: string;
}): ScoreboardDetailQuestionPreview[] => {
  return options.module.questions.map((question) => {
    return {
      text:
        options.contextLabel === undefined
          ? question.prompt
          : `${options.contextLabel} - ${question.prompt}`,
      statusTone: resolveQuestionStatusTone(
        options.latestEntries.get(question.id),
      ),
    };
  });
};

const buildFallbackEntryPreviews = (
  entries: ScoreboardDetailEntry[],
): ScoreboardDetailQuestionPreview[] => {
  return entries.map((entry) => {
    return {
      text: entry.label,
      statusTone: resolveQuestionStatusTone(entry),
    };
  });
};

const orderQuestions = <T extends { id: string }>(options: {
  questions: T[];
  latestEntries: Map<string, ScoreboardDetailEntry>;
}): T[] => {
  if (options.latestEntries.size === 0) {
    return options.questions;
  }

  const orderedIds = Array.from(options.latestEntries.keys());
  const byId = new Map(
    options.questions.map((question) => [question.id, question]),
  );
  const ordered: T[] = [];
  const seen = new Set<string>();

  for (const id of orderedIds) {
    const question = byId.get(id);

    if (question === undefined) {
      continue;
    }

    ordered.push(question);
    seen.add(id);
  }

  for (const question of options.questions) {
    if (!seen.has(question.id)) {
      ordered.push(question);
    }
  }

  return ordered;
};

const pushQuizQuestions = (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
  titlePrefix: string;
  idPrefix: string;
  topicLabel: string;
  description: string;
  questions: QuizQuestion[];
  latestEntries: Map<string, ScoreboardDetailEntry>;
}): void => {
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-overview`,
    title: `${options.titlePrefix} overview`,
    lines: [
      `Mode: ${SCOREBOARD_MODE_LABEL.quiz}`,
      `Topic: ${options.topicLabel}`,
      `Question count: ${options.questions.length}`,
      `Description: ${options.description}`,
    ],
  });

  const orderedQuestions = orderQuestions({
    questions: options.questions,
    latestEntries: options.latestEntries,
  });

  for (const question of orderedQuestions) {
    const questionIndex = options.questions.findIndex(
      (item) => item.id === question.id,
    );
    pushSection({
      sections: options.sections,
      usedIds: options.usedIds,
      id: `${options.idPrefix}-question-${question.id}`,
      title: `${options.titlePrefix} · Question ${questionIndex + 1}`,
      lines: [
        `Prompt: ${question.prompt}`,
        `Question: ${questionIndex + 1}/${options.questions.length}`,
        `Level: ${question.level}`,
        `Score: ${question.score}`,
        `Type: ${question.type}`,
        ...(buildLatestResultLine(options.latestEntries.get(question.id)) ===
        undefined
          ? []
          : [
              buildLatestResultLine(options.latestEntries.get(question.id)) ??
                "",
            ]),
        "Answers:",
        ...question.answers.map((answer) => {
          return `- ${answer.id}. ${answer.label}${answer.isCorrect ? " [correct]" : ""}`;
        }),
        "Explanation:",
        question.explanation,
      ],
    });
  }
};

const pushAssessmentQuestions = (options: {
  sections: SectionBucket[];
  usedIds: Set<string>;
  titlePrefix: string;
  idPrefix: string;
  module: AssessmentModule;
  latestEntries: Map<string, ScoreboardDetailEntry>;
}): void => {
  pushSection({
    sections: options.sections,
    usedIds: options.usedIds,
    id: `${options.idPrefix}-overview`,
    title: `${options.titlePrefix} overview`,
    lines: [
      `Mode: ${SCOREBOARD_MODE_LABEL.assessment}`,
      `Topic: ${options.module.topic}`,
      `Question count: ${options.module.questions.length}`,
      `Passing score: ${options.module.passingScore}`,
      `Description: ${options.module.description}`,
    ],
  });

  const orderedQuestions = orderQuestions({
    questions: options.module.questions,
    latestEntries: options.latestEntries,
  });

  for (const question of orderedQuestions) {
    const questionIndex = options.module.questions.findIndex(
      (item) => item.id === question.id,
    );
    pushSection({
      sections: options.sections,
      usedIds: options.usedIds,
      id: `${options.idPrefix}-question-${question.id}`,
      title: `${options.titlePrefix} · Question ${questionIndex + 1}`,
      lines: [
        `Prompt: ${question.prompt}`,
        `Question: ${questionIndex + 1}/${options.module.questions.length}`,
        `Level: ${question.level}`,
        `Score: ${question.score}`,
        ...(buildLatestResultLine(options.latestEntries.get(question.id)) ===
        undefined
          ? []
          : [
              buildLatestResultLine(options.latestEntries.get(question.id)) ??
                "",
            ]),
        "Reference answer:",
        question.referenceAnswer,
        "Rubric:",
        ...question.gradingRubric.map((item) => `- ${item}`),
      ],
    });
  }
};

const pushChallengeSections = async (options: {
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

const resolveExamRefs = (options: {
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

const resolveExamChildRun = (options: {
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

const resolveMixedExamQuestionsForExam = (options: {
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

const pushExamSections = async (options: {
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

export const loadScoreboardDetailQuestionPreviews = async (
  itemSummary: ScoreboardItemSummary,
): Promise<ScoreboardDetailQuestionPreview[]> => {
  const repository = loadContentRepository();
  const challengeManifests = loadAllChallengeManifests();

  if (itemSummary.mode === "quiz") {
    const latestEntries = collectLatestEntries(itemSummary.latestRun);

    if (itemSummary.itemId === QUIZ_MIXED_EXAM_KEY) {
      const questionMap = new Map(
        repository.quizModules.flatMap((module) => {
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

      return buildQuizQuestionPreviews({
        questions: selectedQuestions,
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
      const latestEntries = collectLatestEntries(options.itemSummary.latestRun);
      const questionMap = new Map(
        repository.quizModules.flatMap((module) => {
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
