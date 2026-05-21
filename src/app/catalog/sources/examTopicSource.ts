/**
 * ExamTopicSource — catalog-backed exam preset publication
 */

import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";
import { validateAgainst } from "@/app/catalog/sources/_shared";
import { runExamWithPreset } from "@/app/flows/modes/exam";

type ExamEnvelope = {
  key: string;
  category: "preset";
  label: string;
  module?: null;
  meta: {
    details: string;
    quiz: number;
    assessment: number;
    challenges: number;
    timeBudgetMin: number;
  };
};

export const examTopicSource: TopicSource<ExamEnvelope> = {
  section: "exams",
  metadataRoot: "metadata/exams",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    return validateAgainst<ExamEnvelope>("exam", raw, source);
  },

  async resolveEntry() {
    // pure data — no module
  },

  toTopic(record: MetadataRecord<ExamEnvelope>): Topic {
    const preset = record.meta.meta;

    return {
      key: `exam-${record.key}`,
      label: record.label,
      group: TOPIC_GROUP.exam,
      category: "Presets",
      description: `${preset.details} · soft budget ${preset.timeBudgetMin} min.`,
      modes: [
        {
          mode: LEARNING_MODE.exam,
          run: (context) => runExamWithPreset(context, record.key),
        },
      ],
    };
  },
};
