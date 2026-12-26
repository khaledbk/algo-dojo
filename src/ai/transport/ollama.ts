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
import { MAX_REVIEW_OUTPUT_TOKENS } from "@/ai/transport/limits";

type FetchLike = typeof fetch;

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
  error?: string;
  done?: boolean;
  done_reason?: string;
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

export class OllamaNativeReviewTransport implements AiReviewTransport {
  constructor(
    private readonly config: AiReviewConfig,
    private readonly fetchImpl: FetchLike = fetch,
  ) {}

  async review(request: AiReviewRequest): Promise<string> {
    const response = await this.fetchImpl(
      `${this.config.baseURL.replace(/\/$/, "")}/chat`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(this.config.apiKey.length > 0
            ? { Authorization: `Bearer ${this.config.apiKey}` }
            : {}),
        },
        body: JSON.stringify({
          model: this.config.model,
          stream: false,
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
          options: {
            temperature: 0,
            top_p: 0.1,
            num_predict: MAX_REVIEW_OUTPUT_TOKENS,
          },
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      },
    );

    const payload = (await response
      .json()
      .catch(() => null)) as OllamaChatResponse | null;

    if (!response.ok) {
      const detail = payload?.error?.trim();
      throw new Error(
        detail === undefined || detail.length === 0
          ? `Ollama review request failed with status ${response.status}.`
          : `Ollama review request failed with status ${response.status}: ${detail}`,
      );
    }

    const content = payload?.message?.content;
    return typeof content === "string" ? content.trim() : "";
  }
}

export class OllamaNativeSessionTransport implements AiSessionTransport {
  constructor(
    private readonly config: AiReviewConfig,
    private readonly fetchImpl: FetchLike = fetch,
  ) {}

  async generate(prompt: AiSessionPrompt): Promise<string> {
    const response = await this.fetchImpl(
      `${this.config.baseURL.replace(/\/$/, "")}/chat`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(this.config.apiKey.length > 0
            ? { Authorization: `Bearer ${this.config.apiKey}` }
            : {}),
        },
        body: JSON.stringify({
          model: this.config.model,
          think: false,
          stream: false,
          messages: [
            { role: "system", content: prompt.systemPrompt },
            { role: "user", content: prompt.userPrompt },
          ],
          options: {
            temperature: 0.1,
            top_p: 0.2,
            num_predict: 420,
          },
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      },
    );

    const payload = (await response
      .json()
      .catch(() => null)) as OllamaChatResponse | null;

    if (!response.ok) {
      const detail = payload?.error?.trim();
      throw new Error(
        detail === undefined || detail.length === 0
          ? `Ollama session request failed with status ${response.status}.`
          : `Ollama session request failed with status ${response.status}: ${detail}`,
      );
    }

    const content = payload?.message?.content;
    return typeof content === "string" ? content.trim() : "";
  }

  async stream(
    prompt: AiSessionPrompt,
    onEvent: (event: AiSessionStreamEvent) => void,
  ): Promise<string> {
    const response = await this.fetchImpl(
      `${this.config.baseURL.replace(/\/$/, "")}/chat`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(this.config.apiKey.length > 0
            ? { Authorization: `Bearer ${this.config.apiKey}` }
            : {}),
        },
        body: JSON.stringify({
          model: this.config.model,
          think: false,
          stream: true,
          messages: [
            { role: "system", content: prompt.systemPrompt },
            { role: "user", content: prompt.userPrompt },
          ],
          options: {
            temperature: 0.1,
            top_p: 0.2,
            num_predict: 420,
          },
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      },
    );

    if (!response.ok) {
      const payload = (await response
        .json()
        .catch(() => null)) as OllamaChatResponse | null;
      const detail = payload?.error?.trim();
      throw new Error(
        detail === undefined || detail.length === 0
          ? `Ollama session request failed with status ${response.status}.`
          : `Ollama session request failed with status ${response.status}: ${detail}`,
      );
    }

    if (response.body === null) {
      const buffered = await this.generate(prompt);
      if (buffered.length > 0) {
        onEvent({ type: "answer-delta", text: buffered });
      }
      onEvent({ type: "done", finishReason: "stop" });
      return buffered;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let answer = "";
    let finishReason: AiSessionFinishReason = "unknown";

    const flushLine = (line: string): void => {
      const trimmedLine = line.trim();

      if (trimmedLine.length === 0) {
        return;
      }

      const payload = JSON.parse(trimmedLine) as OllamaChatResponse;
      const delta = payload.message?.content ?? "";

      if (delta.length > 0) {
        answer += delta;
        onEvent({ type: "answer-delta", text: delta });
      }

      if (payload.done === true) {
        finishReason = normalizeFinishReason(payload.done_reason);
      }
    };

    while (true) {
      const { done, value } = await reader.read();

      buffer += decoder.decode(value, { stream: !done });
      let newlineIndex = buffer.indexOf("\n");

      while (newlineIndex >= 0) {
        flushLine(buffer.slice(0, newlineIndex));
        buffer = buffer.slice(newlineIndex + 1);
        newlineIndex = buffer.indexOf("\n");
      }

      if (done) {
        break;
      }
    }

    if (buffer.trim().length > 0) {
      flushLine(buffer);
    }

    onEvent({ type: "done", finishReason });
    return answer.trim();
  }
}
