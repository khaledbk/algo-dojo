export type AiSessionMode =
  | "benchmark"
  | "read"
  | "run"
  | "scoreboard"
  | "assessment"
  | "challenge";

export type AiSessionStatusSource = "provider" | "model" | "synthetic";

export type AiSessionCapabilities = {
  citations: boolean;
  sourceQuotes: boolean;
  reasoningSignals: boolean;
  streaming: boolean;
};

export type AiSessionContextSection = {
  id: string;
  title: string;
  text: string;
  citable: boolean;
  quoteable: boolean;
};

export type AiSessionContextPacket = {
  sessionKey: string;
  title: string;
  sections: AiSessionContextSection[];
};

export type AiSessionTurn = {
  speaker: "candidate" | "ai-assistant";
  text: string;
};

export type AiSessionPrompt = {
  systemPrompt: string;
  userPrompt: string;
};

export type AiSessionRequest = {
  mode: AiSessionMode;
  contextPacket: AiSessionContextPacket;
  userTurn: {
    rawInput: string;
    normalizedInput: string;
  };
  history: AiSessionTurn[];
  capabilities: AiSessionCapabilities;
  prompt: AiSessionPrompt;
};

export type AiSessionFinishReason = "stop" | "length" | "error" | "unknown";

export type AiSessionStreamEvent =
  | {
      type: "status";
      source: AiSessionStatusSource;
      label: string;
    }
  | {
      type: "answer-delta";
      text: string;
    }
  | {
      type: "citation";
      sectionId: string;
      label: string;
    }
  | {
      type: "quote";
      sectionId: string;
      text: string;
    }
  | {
      type: "done";
      finishReason: AiSessionFinishReason;
    }
  | {
      type: "error";
      message: string;
      retryable: boolean;
    };

export interface AiSessionTransport {
  generate(prompt: AiSessionPrompt): Promise<string>;
  stream(
    prompt: AiSessionPrompt,
    onEvent: (event: AiSessionStreamEvent) => void,
  ): Promise<string>;
}

export interface AiSessionGateway {
  readonly enabled: boolean;
  readonly model: string;
  generate(request: AiSessionRequest): Promise<string>;
  stream(
    request: AiSessionRequest,
    onEvent: (event: AiSessionStreamEvent) => void,
  ): Promise<string>;
}
