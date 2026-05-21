/**
 * PracticeAlgorithmTopicSource
 * Builds read or read-plus-run topics from shared algorithm metadata.
 */

import { buildReadModeAdapter } from "@/app/flows/modes/read";
import {
  buildRunModeAdapter,
  type RunArgumentSpec,
} from "@/app/flows/modes/run";
import { assertExports, validateAgainst } from "@/app/catalog/sources/_shared";
import {
  skipDiscoveryRecord,
  type MetadataRecord,
  type TopicSource,
} from "@/app/catalog/topicSource";
import {
  ALGORITHM_TOPIC_CATEGORY,
  TOPIC_GROUP,
  type Topic,
} from "@/app/types/topic";

type PracticeSample = {
  input: unknown;
  expected: unknown;
};

type PracticeAlgorithmMeta = {
  mode: "practice";
  order?: number;
  summary: string;
  complexity: { time: string; space: string };
  learningNotes: string[];
  args: Record<string, unknown>;
  runArgs?: RunArgumentSpec[];
  samples?: PracticeSample[];
  templatePath?: string;
  tags?: string[];
};

type PracticeAlgorithmEnvelope = {
  key: string;
  category: string;
  label: string;
  module: string;
  entry?: string;
  prepare?: string | null;
  meta: PracticeAlgorithmMeta;
};

const PRACTICE_CATEGORY_LABEL: Record<string, string> = {
  strings: "Strings",
  "sliding-window": "Sliding Window",
  "two-pointers": "Two Pointers",
  "dynamic-programming": "Dynamic Programming",
};

const formatCategoryLabel = (category: string): string => {
  return (
    PRACTICE_CATEGORY_LABEL[category] ??
    category
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const ensurePracticeEnvelope = (
  envelope: PracticeAlgorithmEnvelope,
  source: string,
): PracticeAlgorithmEnvelope => {
  if (envelope.meta.mode !== "practice") {
    skipDiscoveryRecord(
      `${source} declares mode="${envelope.meta.mode}" — practiceAlgorithmTopicSource skips non-practice records`,
    );
  }

  if (
    typeof envelope.meta.summary !== "string" ||
    envelope.meta.summary.length === 0
  ) {
    throw new Error(`${source} is missing meta.summary`);
  }

  if (
    !Array.isArray(envelope.meta.learningNotes) ||
    envelope.meta.learningNotes.some((note) => typeof note !== "string")
  ) {
    throw new Error(`${source} is missing meta.learningNotes`);
  }

  if (!isRecord(envelope.meta.args)) {
    throw new Error(`${source} is missing meta.args`);
  }

  if (
    envelope.meta.runArgs !== undefined &&
    (!Array.isArray(envelope.meta.runArgs) ||
      envelope.meta.runArgs.some(
        (arg) =>
          !isRecord(arg) ||
          typeof arg.name !== "string" ||
          typeof arg.type !== "string",
      ))
  ) {
    throw new Error(`${source} has invalid meta.runArgs`);
  }

  return envelope;
};

const formatSample = (sample: PracticeSample): string => {
  return `  in:  ${JSON.stringify(sample.input)}\n  out: ${JSON.stringify(sample.expected)}`;
};

const buildIntro = (meta: PracticeAlgorithmMeta): string[] => {
  const lines: string[] = [];
  lines.push(meta.summary);
  lines.push("");
  lines.push(`Time:  ${meta.complexity.time}`);
  lines.push(`Space: ${meta.complexity.space}`);

  if (meta.samples !== undefined && meta.samples.length > 0) {
    lines.push("");
    lines.push("Worked examples:");
    for (const sample of meta.samples) {
      lines.push(formatSample(sample));
    }
  }

  return lines;
};

export const practiceAlgorithmTopicSource: TopicSource<PracticeAlgorithmEnvelope> =
  {
    section: "practice",
    metadataRoot: "metadata/algorithms",
    metadataGlob: "**/*.json",

    validate(raw, source) {
      const envelope = validateAgainst<PracticeAlgorithmEnvelope>(
        "algorithm",
        raw,
        source,
      );
      return ensurePracticeEnvelope(envelope, source);
    },

    async resolveEntry(record: MetadataRecord<PracticeAlgorithmEnvelope>) {
      await assertExports(record.meta.module, [
        record.meta.entry ?? null,
        record.meta.prepare ?? null,
      ]);
    },

    toTopic(record: MetadataRecord<PracticeAlgorithmEnvelope>): Topic {
      const envelope = record.meta;
      const categoryLabel = formatCategoryLabel(record.category);
      const sourcePaths = [envelope.module];

      if (envelope.meta.templatePath !== undefined) {
        sourcePaths.push(envelope.meta.templatePath);
      }

      const readContent = {
        title: `Read · ${record.label}`,
        intro: buildIntro(envelope.meta),
        sourcePaths,
        learningNotes: envelope.meta.learningNotes,
      };

      const runArgs = envelope.meta.runArgs ?? [];
      const modes =
        runArgs.length > 0
          ? [
              buildRunModeAdapter({
                title: `Run · ${record.label}`,
                key: record.key,
                label: record.label,
                category: categoryLabel,
                summary: envelope.meta.summary,
                learningNotes: envelope.meta.learningNotes,
                samples: envelope.meta.samples,
                readContent,
                args: runArgs,
              }),
            ]
          : [buildReadModeAdapter(readContent)];

      return {
        key: `practice-${record.key}`,
        label: record.label,
        group: TOPIC_GROUP.algorithms,
        algorithmCategory: ALGORITHM_TOPIC_CATEGORY.practice,
        category: categoryLabel,
        description: envelope.meta.summary,
        modes,
      };
    },
  };
