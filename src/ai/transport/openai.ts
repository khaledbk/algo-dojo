import OpenAI from "openai";
import { MAX_REVIEW_OUTPUT_TOKENS } from "@/ai/transport/limits";
import type {
  AiReviewConfig,
  AiReviewRequest,
  AiReviewTransport,
} from "@/ai/types";
import type {
  AiSessionFinishReason,
  AiSessionPrompt,
  AiSessionStreamEvent,
  AiSessionTransport,
} from "@/ai/session/types";

const extractTextContent = (value: unknown, trim: boolean): string => {
  if (typeof value === "string") {
    return trim ? value.trim() : value;
  }

  if (!Array.isArray(value)) {
    return "";
  }

  const combined = value
    .map((part) => {
      if (typeof part === "string") {
        return part;
      }

      if (
        typeof part === "object" &&
        part !== null &&
        typeof (part as { text?: unknown }).text === "string"
      ) {
        return (part as { text: string }).text;
      }

      return "";
    })
    .join("");

  return trim ? combined.trim() : combined;
};

const extractMessageContent = (value: unknown): string => {
  return extractTextContent(value, true);
};

const extractDeltaContent = (value: unknown): string => {
  return extractTextContent(value, false);
};

const normalizeFinishReason = (value: unknown): AiSessionFinishReason => {
  switch (value) {
    case "stop":
      return "stop";
    case "length":
      return "length";
    default:
      return "unknown";
  }
};

export class OpenAiCompatibleReviewTransport implements AiReviewTransport {
  private readonly client: OpenAI;

  constructor(private readonly config: AiReviewConfig) {
    this.client = new OpenAI({
      baseURL: config.baseURL,
      apiKey: config.apiKey,
      timeout: config.timeoutMs,
    });
  }

  async review(request: AiReviewRequest): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.config.model,
      temperature: 0,
      top_p: 0.1,
      max_tokens: MAX_REVIEW_OUTPUT_TOKENS,
      messages: [
        {
          role: "system",
          content: request.systemPrompt,
        },
        {
          role: "user",
          content: request.userPrompt,
        },
      ],
    });

    return extractMessageContent(response.choices[0]?.message?.content);
  }
}

export class OpenAiCompatibleSessionTransport implements AiSessionTransport {
  private readonly client: OpenAI;

  constructor(private readonly config: AiReviewConfig) {
    this.client = new OpenAI({
      baseURL: config.baseURL,
      apiKey: config.apiKey,
      timeout: config.timeoutMs,
    });
  }

  async generate(prompt: AiSessionPrompt): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.config.model,
      temperature: 0.1,
      top_p: 0.2,
      max_tokens: 420,
      messages: [
        { role: "system", content: prompt.systemPrompt },
        { role: "user", content: prompt.userPrompt },
      ],
    });

    return extractMessageContent(response.choices[0]?.message?.content);
  }

  async stream(
    prompt: AiSessionPrompt,
    onEvent: (event: AiSessionStreamEvent) => void,
  ): Promise<string> {
    const stream = await this.client.chat.completions.create({
      model: this.config.model,
      temperature: 0.1,
      top_p: 0.2,
      max_tokens: 420,
      stream: true,
      messages: [
        { role: "system", content: prompt.systemPrompt },
        { role: "user", content: prompt.userPrompt },
      ],
    });

    let answer = "";
    let finishReason: AiSessionFinishReason = "unknown";

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      const delta = extractDeltaContent(choice?.delta?.content);

      if (delta.length > 0) {
        answer += delta;
        onEvent({ type: "answer-delta", text: delta });
      }

      finishReason = normalizeFinishReason(choice?.finish_reason);
    }

    onEvent({ type: "done", finishReason });
    return answer.trim();
  }
}
