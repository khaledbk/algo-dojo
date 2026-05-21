import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { MetadataRecord, TopicSource } from "@/app/catalog/topicSource";
import {
  validateChallengeManifest,
  type ChallengeManifest,
} from "@/challenges/registry";
import { LEARNING_MODE, TOPIC_GROUP, type Topic } from "@/app/types/topic";

/**
 * ChallengeTopicSource
 * Discover validates challenge manifests now stored under metadata/challenges.
 */

type ChallengeEnvelope = ChallengeManifest & {
  label: string;
  module: null;
};

const CHALLENGE_CATEGORY_LABEL: Record<string, string> = {
  "sliding-window": "Sliding Window",
  "two-pointers": "Two Pointers",
  "binary-search": "Binary Search",
  dp: "Dynamic Programming",
};

const labelChallengeCategory = (manifestCategory: string): string => {
  return CHALLENGE_CATEGORY_LABEL[manifestCategory] ?? manifestCategory;
};

const buildChallengeEnvelope = (
  manifest: ChallengeManifest,
): ChallengeEnvelope => {
  return {
    ...manifest,
    label: manifest.title,
    module: null,
  };
};

export const challengeTopicSource: TopicSource<ChallengeEnvelope> = {
  section: "challenges",
  metadataRoot: "metadata/challenges",
  metadataGlob: "**/*.json",

  validate(raw, source) {
    return buildChallengeEnvelope(validateChallengeManifest(raw, source));
  },

  async resolveEntry(record: MetadataRecord<ChallengeEnvelope>) {
    const problemAbs = resolve(process.cwd(), record.meta.problemPath);
    if (!existsSync(problemAbs)) {
      throw new Error(
        `${record.source} references missing problem file "${record.meta.problemPath}"`,
      );
    }

    const referenceAbs = resolve(process.cwd(), record.meta.referencePath);
    if (!existsSync(referenceAbs)) {
      throw new Error(
        `${record.source} references missing reference file "${record.meta.referencePath}"`,
      );
    }
  },

  toTopic(record: MetadataRecord<ChallengeEnvelope>): Topic {
    const manifest = record.meta;

    return {
      key: `challenge-${manifest.key}`,
      label: manifest.title,
      group: TOPIC_GROUP.challenges,
      category: labelChallengeCategory(manifest.category),
      description: `${manifest.tests.length} test cases · paste-only grading.`,
      modes: [
        {
          mode: LEARNING_MODE.challenge,
          run: async (context) => {
            const { runChallengeForManifest } =
              await import("@/app/flows/modes/challenge");
            return runChallengeForManifest(context, manifest);
          },
        },
      ],
    };
  },
};
