import type {
  QuestionLevel,
  QuizAnswer,
  QuizModule,
  QuizQuestion,
  QuizQuestionType,
} from "@/content/types";

const LEVELS: QuestionLevel[] = ["easy", "mid", "hard"];
const QUESTION_TYPES: QuizQuestionType[] = ["multiple-choice", "true-false"];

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

const asNumber = (value: unknown, path: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${path} must be a finite number.`);
  }

  return value;
};

const asPositiveInteger = (value: unknown, path: string): number => {
  const numericValue = asNumber(value, path);

  if (!Number.isInteger(numericValue) || numericValue <= 0) {
    throw new Error(`${path} must be a positive integer.`);
  }

  return numericValue;
};

const asLevel = (value: unknown, path: string): QuestionLevel => {
  const level = asString(value, path) as QuestionLevel;

  if (!LEVELS.includes(level)) {
    throw new Error(`${path} must be one of ${LEVELS.join(", ")}.`);
  }

  return level;
};

const asQuestionType = (value: unknown, path: string): QuizQuestionType => {
  const questionType = asString(value, path) as QuizQuestionType;

  if (!QUESTION_TYPES.includes(questionType)) {
    throw new Error(`${path} must be one of ${QUESTION_TYPES.join(", ")}.`);
  }

  return questionType;
};

const asAnswer = (value: unknown, path: string): QuizAnswer => {
  const record = asRecord(value, path);

  if (typeof record.isCorrect !== "boolean") {
    throw new Error(`${path}.isCorrect must be a boolean.`);
  }

  return {
    id: asString(record.id, `${path}.id`),
    label: asString(record.label, `${path}.label`),
    isCorrect: record.isCorrect,
  };
};

const asAnswers = (
  value: unknown,
  path: string,
  questionType: QuizQuestionType,
): QuizAnswer[] => {
  if (!Array.isArray(value) || value.length < 2) {
    throw new Error(`${path} must contain at least two answers.`);
  }

  const answers = value.map((answer, index) => {
    return asAnswer(answer, `${path}[${index}]`);
  });
  const correctAnswers = answers.filter((answer) => answer.isCorrect);

  if (correctAnswers.length !== 1) {
    throw new Error(`${path} must contain exactly one correct answer.`);
  }

  if (questionType === "true-false" && answers.length !== 2) {
    throw new Error(`${path} must contain exactly two answers for true-false.`);
  }

  return answers;
};

const asQuestion = (value: unknown, path: string): QuizQuestion => {
  const record = asRecord(value, path);
  const questionType = asQuestionType(record.type, `${path}.type`);

  return {
    id: asString(record.id, `${path}.id`),
    prompt: asString(record.prompt, `${path}.prompt`),
    level: asLevel(record.level, `${path}.level`),
    score: asPositiveInteger(record.score, `${path}.score`),
    type: questionType,
    explanation: asString(record.explanation, `${path}.explanation`),
    answers: asAnswers(record.answers, `${path}.answers`, questionType),
  };
};

export const validateQuizModule = (
  value: unknown,
  source: string,
): QuizModule => {
  const record = asRecord(value, source);

  if (record.kind !== "qcm") {
    throw new Error(`${source}.kind must be "qcm".`);
  }

  if (!Array.isArray(record.questions) || record.questions.length === 0) {
    throw new Error(`${source}.questions must contain at least one question.`);
  }

  return {
    kind: "qcm",
    moduleKey: asString(record.moduleKey, `${source}.moduleKey`),
    topic: asString(record.topic, `${source}.topic`),
    moduleLabel: asString(record.moduleLabel, `${source}.moduleLabel`),
    description: asString(record.description, `${source}.description`),
    version: asPositiveInteger(record.version, `${source}.version`),
    passingScore: asPositiveInteger(
      record.passingScore,
      `${source}.passingScore`,
    ),
    questions: record.questions.map((question, index) => {
      return asQuestion(question, `${source}.questions[${index}]`);
    }),
  };
};
