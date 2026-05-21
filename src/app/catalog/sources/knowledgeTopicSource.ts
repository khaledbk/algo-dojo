/**
 * Knowledge TopicSources (quiz + assessment)
 * Discover validates the full module payload and derives catalog labels from it.
 */

import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import { validateQuizModule } from "@/content/qcm/schema";
import { validateAssessmentModule } from "@/content/assessment/schema";
import type { QuizModule, AssessmentModule } from "@/content/types";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";

type KnowledgeEnvelope<TModule extends QuizModule | AssessmentModule> =
  TModule & {
    key: string;
    category: string;
    label: string;
    module: null;
  };

const slugifyKnowledgeTopic = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
};

const buildKnowledgeEnvelope = <TModule extends QuizModule | AssessmentModule>(
  module: TModule,
): KnowledgeEnvelope<TModule> => {
  return {
    ...module,
    key: module.moduleKey,
    category: slugifyKnowledgeTopic(module.topic),
    label: module.moduleLabel,
    module: null,
  };
};

const buildQuizTopic = (
  record: MetadataRecord<KnowledgeEnvelope<QuizModule>>,
): Topic => {
  const module = record.meta;

  return {
    key: `quiz-${module.moduleKey}`,
    label: module.moduleLabel,
    group: TOPIC_GROUP.knowledge,
    category: "Quiz",
    description: `${module.description} · ${module.questions.length} questions.`,
    modes: [
      {
        mode: LEARNING_MODE.quiz,
        hint: `${module.questions.length} questions`,
        run: async (context) => {
          const { buildQuizModuleDemos } =
            await import("@/app/flows/knowledge/quiz");
          const demo = buildQuizModuleDemos([module])[0];
          return demo?.run(context);
        },
      },
    ],
  };
};

const buildAssessmentTopic = (
  record: MetadataRecord<KnowledgeEnvelope<AssessmentModule>>,
): Topic => {
  const module = record.meta;

  return {
    key: `assessment-${module.moduleKey}`,
    label: module.moduleLabel,
    group: TOPIC_GROUP.knowledge,
    category: "Assessment",
    description: `${module.description} · ${module.questions.length} questions.`,
    modes: [
      {
        mode: LEARNING_MODE.assessment,
        hint: `${module.questions.length} questions`,
        run: async (context) => {
          const { buildAssessmentModuleDemos } =
            await import("@/app/flows/knowledge/assessment");
          const demo = buildAssessmentModuleDemos([module])[0];
          return demo?.run(context);
        },
      },
    ],
  };
};

export const quizKnowledgeTopicSource: TopicSource<
  KnowledgeEnvelope<QuizModule>
> = {
  section: "quiz",
  metadataRoot: "metadata/knowledge/quiz",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    return buildKnowledgeEnvelope(validateQuizModule(raw, source));
  },

  async resolveEntry() {
    // Knowledge modules carry their payload inline — no source module to import.
  },

  toTopic(record: MetadataRecord<KnowledgeEnvelope<QuizModule>>): Topic {
    return buildQuizTopic(record);
  },
};

export const assessmentKnowledgeTopicSource: TopicSource<
  KnowledgeEnvelope<AssessmentModule>
> = {
  section: "assessment",
  metadataRoot: "metadata/knowledge/assessment",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    return buildKnowledgeEnvelope(validateAssessmentModule(raw, source));
  },

  async resolveEntry() {
    // see quizKnowledgeTopicSource.resolveEntry
  },

  toTopic(record: MetadataRecord<KnowledgeEnvelope<AssessmentModule>>): Topic {
    return buildAssessmentTopic(record);
  },
};
