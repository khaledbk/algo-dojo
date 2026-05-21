import type {
  QuestionLevel,
  AssessmentModule,
  AssessmentQuestion,
} from "@/content/types";

const LEVELS: QuestionLevel[] = ["easy", "mid", "hard"];

type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown, path: string): JsonRecord => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${path} must be an object.`);
  }

  return value as JsonRecord;
};

const asString = (value: unknown, path: string): string => {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${path} must be a non-empty string.`);
  }

  return value;
};

const asPositiveInteger = (value: unknown, path: string): number => {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value <= 0 ||
    !Number.isFinite(value)
  ) {
    throw new Error(`${path} must be a positive integer.`);
  }

  return value;
};

const asLevel = (value: unknown, path: string): QuestionLevel => {
  const level = asString(value, path) as QuestionLevel;

  if (!LEVELS.includes(level)) {
    throw new Error(`${path} must be one of ${LEVELS.join(", ")}.`);
  }

  return level;
};

const asStringArray = (value: unknown, path: string): string[] => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${path} must contain at least one string item.`);
  }

  return value.map((entry, index) => {
    return asString(entry, `${path}[${index}]`);
  });
};

const asAssessmentQuestion = (
  value: unknown,
  path: string,
): AssessmentQuestion => {
  const record = asRecord(value, path);

  return {
    id: asString(record.id, `${path}.id`),
    prompt: asString(record.prompt, `${path}.prompt`),
    level: asLevel(record.level, `${path}.level`),
    score: asPositiveInteger(record.score, `${path}.score`),
    referenceAnswer: asString(
      record.referenceAnswer,
      `${path}.referenceAnswer`,
    ),
    gradingRubric: asStringArray(record.gradingRubric, `${path}.gradingRubric`),
  };
};

export const validateAssessmentModule = (
  value: unknown,
  source: string,
): AssessmentModule => {
  const record = asRecord(value, source);

  if (record.kind !== "assessment") {
    throw new Error(`${source}.kind must be "assessment".`);
  }

  if (!Array.isArray(record.questions) || record.questions.length === 0) {
    throw new Error(`${source}.questions must contain at least one question.`);
  }

  return {
    kind: "assessment",
    moduleKey: asString(record.moduleKey, `${source}.moduleKey`),
    topic: asString(record.topic, `${source}.topic`),
    moduleLabel: asString(record.moduleLabel, `${source}.moduleLabel`),
    description: asString(record.description, `${source}.description`),
    version: asPositiveInteger(record.version, `${source}.version`),
    maxAttempts: asPositiveInteger(record.maxAttempts, `${source}.maxAttempts`),
    passingScore: asPositiveInteger(
      record.passingScore,
      `${source}.passingScore`,
    ),
    questions: record.questions.map((question, index) => {
      return asAssessmentQuestion(question, `${source}.questions[${index}]`);
    }),
  };
};
