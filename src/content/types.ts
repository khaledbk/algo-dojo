export type QuestionLevel = "easy" | "mid" | "hard";

export type QuizQuestionType = "multiple-choice" | "true-false";

export type QuizAnswer = {
  id: string;
  label: string;
  isCorrect: boolean;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  level: QuestionLevel;
  score: number;
  type: QuizQuestionType;
  explanation: string;
  answers: QuizAnswer[];
};

export type QuizModule = {
  kind: "qcm";
  moduleKey: string;
  topic: string;
  moduleLabel: string;
  description: string;
  version: number;
  passingScore: number;
  questions: QuizQuestion[];
};

export type AssessmentQuestion = {
  id: string;
  prompt: string;
  level: QuestionLevel;
  score: number;
  referenceAnswer: string;
  gradingRubric: string[];
};

export type AssessmentModule = {
  kind: "assessment";
  moduleKey: string;
  topic: string;
  moduleLabel: string;
  description: string;
  version: number;
  maxAttempts: number;
  passingScore: number;
  questions: AssessmentQuestion[];
};

export type ContentRepository = {
  quizModules: QuizModule[];
  assessmentModules: AssessmentModule[];
  summary: {
    quizModuleCount: number;
    quizQuestionCount: number;
    assessmentModuleCount: number;
    assessmentQuestionCount: number;
  };
};
