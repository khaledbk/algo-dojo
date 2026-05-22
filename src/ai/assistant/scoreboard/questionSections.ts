import {
  pushSection,
  buildLatestResultLine,
  resolveQuestionStatusTone,
} from "@/ai/assistant/scoreboard/sections";
import type {
  ScoreboardDetailQuestionPreview,
  SectionBucket,
} from "@/ai/assistant/scoreboard/types";
import { SCOREBOARD_MODE_LABEL } from "@/app/services/scoreboard/types";
import type { ScoreboardDetailEntry } from "@/app/services/scoreboard/types";
import type { AssessmentModule, QuizQuestion } from "@/content/types";

export const buildQuizQuestionPreviews = (options: {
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

export const buildAssessmentQuestionPreviews = (options: {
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

export const buildFallbackEntryPreviews = (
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

export const pushQuizQuestions = (options: {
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

export const pushAssessmentQuestions = (options: {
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
