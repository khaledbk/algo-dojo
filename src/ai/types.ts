export type AiReviewRequest = {
  systemPrompt: string;
  userPrompt: string;
};

export type AiReviewProvider =
  | "ollama-local"
  | "ollama-cloud"
  | "openai"
  | "openrouter"
  | "openai-compatible";

export type AiReviewTransportKind = "openai-compatible" | "ollama-native";

export type AiReviewConfig = {
  provider: AiReviewProvider;
  baseURL: string;
  model: string;
  timeoutMs: number;
  apiKey: string;
  enabled: boolean;
};

export interface AiReviewTransport {
  review(request: AiReviewRequest): Promise<string>;
}

export type AiReviewResponseValidator<T> = (value: unknown) => T;

export interface AiReviewGateway {
  readonly enabled: boolean;
  readonly model: string;
  review(request: AiReviewRequest): Promise<string>;
  reviewStructured<T>(
    request: AiReviewRequest,
    validate: AiReviewResponseValidator<T>,
  ): Promise<T>;
}

export type AssessmentAnswerGrade = {
  passed: boolean;
  matchedRubricItems: string[];
  missingRubricItems: string[];
  feedback: string;
  confidence: "low" | "medium" | "high";
  coverageScore: number;
  usedFallback: boolean;
  fallbackReason?: string;
};
