import type { AssessmentQuestion } from "@/content/types";
import { getAiReviewGateway } from "@/ai";
import { formatAiReviewFallbackReason } from "@/ai/review/failure";
import { buildAssessmentAnswerReviewRequest } from "@/ai/review/prompt";
import type { AiReviewGateway, AssessmentAnswerGrade } from "@/ai/types";

const PASSING_COVERAGE_RATIO = 0.67;

const normalizeValue = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
};

const normalizeConfidence = (value: unknown): "low" | "medium" | "high" => {
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const normalizedValue = value <= 1 ? value * 100 : value;

    if (normalizedValue >= 85) {
      return "high";
    }

    if (normalizedValue >= 60) {
      return "medium";
    }

    return "low";
  }

  throw new Error("Invalid review confidence.");
};

const mapRubricItems = (
  candidateItems: unknown,
  rubric: string[],
): string[] => {
  if (!Array.isArray(candidateItems)) {
    return [];
  }

  const mappedItems = new Set<string>();

  for (const item of candidateItems) {
    if (typeof item !== "string") {
      continue;
    }

    const normalizedItem = normalizeValue(item);

    const matchingRubricItem = rubric.find((rubricItem) => {
      const normalizedRubric = normalizeValue(rubricItem);

      return (
        normalizedRubric === normalizedItem ||
        normalizedRubric.includes(normalizedItem) ||
        normalizedItem.includes(normalizedRubric)
      );
    });

    if (matchingRubricItem !== undefined) {
      mappedItems.add(matchingRubricItem);
    }
  }

  return Array.from(mappedItems);
};

const createAssessmentGrade = (
  question: AssessmentQuestion,
  matchedRubricItems: string[],
  feedback: string,
  confidence: "low" | "medium" | "high",
  usedFallback: boolean,
  fallbackReason?: string,
): AssessmentAnswerGrade => {
  const missingRubricItems = question.gradingRubric.filter((item) => {
    return !matchedRubricItems.includes(item);
  });
  const coverageScore =
    question.gradingRubric.length === 0
      ? 0
      : matchedRubricItems.length / question.gradingRubric.length;

  return {
    passed: coverageScore >= PASSING_COVERAGE_RATIO,
    matchedRubricItems,
    missingRubricItems,
    feedback,
    confidence,
    coverageScore,
    usedFallback,
    fallbackReason,
  };
};

const matchRubricItemsHeuristically = (
  question: AssessmentQuestion,
  answer: string,
): string[] => {
  const normalizedAnswer = answer.toLowerCase();

  return question.gradingRubric.filter((item) => {
    return item
      .toLowerCase()
      .split(/[^a-z0-9]+/g)
      .filter((token) => token.length > 4)
      .some((token) => normalizedAnswer.includes(token));
  });
};

const mergeMatchedRubricItems = (
  aiMatchedRubricItems: string[],
  heuristicMatchedRubricItems: string[],
): string[] => {
  return Array.from(
    new Set([...aiMatchedRubricItems, ...heuristicMatchedRubricItems]),
  );
};

const validateGrade = (
  value: unknown,
  question: AssessmentQuestion,
  answer: string,
): AssessmentAnswerGrade => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid review grade payload.");
  }

  const record = value as Record<string, unknown>;
  const confidence = normalizeConfidence(record.confidence);

  if (typeof record.feedback !== "string") {
    throw new Error("Invalid review feedback.");
  }

  if (
    !Array.isArray(record.matchedRubricItems) &&
    !Array.isArray(record.missingRubricItems)
  ) {
    throw new Error("Invalid rubric match list.");
  }

  const matchedRubricItems = mapRubricItems(
    record.matchedRubricItems,
    question.gradingRubric,
  );
  const heuristicMatchedRubricItems = matchRubricItemsHeuristically(
    question,
    answer,
  );

  return createAssessmentGrade(
    question,
    mergeMatchedRubricItems(matchedRubricItems, heuristicMatchedRubricItems),
    record.feedback,
    confidence,
    false,
  );
};

const buildFallbackGrade = (
  question: AssessmentQuestion,
  answer: string,
  fallbackReason?: string,
): AssessmentAnswerGrade => {
  const matchedRubricItems = matchRubricItemsHeuristically(question, answer);
  const fallbackConfidence =
    matchedRubricItems.length >= question.gradingRubric.length
      ? "high"
      : matchedRubricItems.length > 0
        ? "medium"
        : "low";
  const fallbackPassed =
    question.gradingRubric.length === 0
      ? false
      : matchedRubricItems.length / question.gradingRubric.length >=
        PASSING_COVERAGE_RATIO;
  const fallbackFeedback = fallbackPassed
    ? "The answer covered enough of the rubric to move on, but you should still tighten the wording and mention the missing details explicitly."
    : "The answer missed too many rubric points. Mention the core concept directly, then connect it to the example or failure mode the question is asking for.";

  return createAssessmentGrade(
    question,
    matchedRubricItems,
    fallbackFeedback,
    fallbackConfidence,
    true,
    fallbackReason,
  );
};

export const gradeAssessmentAnswer = async (
  question: AssessmentQuestion,
  answer: string,
): Promise<AssessmentAnswerGrade> => {
  return createAssessmentAnswerGrader(getAiReviewGateway())(question, answer);
};

export const createAssessmentAnswerGrader = (gateway: AiReviewGateway) => {
  return async (
    question: AssessmentQuestion,
    answer: string,
  ): Promise<AssessmentAnswerGrade> => {
    const prompt = buildAssessmentAnswerReviewRequest({
      model: gateway.model,
      question,
      answer,
      passingCoverageRatio: PASSING_COVERAGE_RATIO,
    });

    try {
      return await gateway.reviewStructured(prompt, (value) => {
        return validateGrade(value, question, answer);
      });
    } catch (error) {
      return buildFallbackGrade(
        question,
        answer,
        formatAiReviewFallbackReason(error, gateway.model),
      );
    }
  };
};
