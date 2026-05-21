import type {
  AiSessionGateway,
  AiSessionMode,
  AiSessionRequest,
  AiSessionStreamEvent,
} from "@/ai/session/types";

export type AiSessionHandler = {
  run(
    request: AiSessionRequest,
    onEvent: (event: AiSessionStreamEvent) => void,
  ): Promise<string>;
};

export type AiSessionBuilder = (gateway: AiSessionGateway) => AiSessionHandler;

export const createAiSessionFactory = (
  builders: Partial<Record<AiSessionMode, AiSessionBuilder>>,
) => {
  return {
    create(mode: AiSessionMode, gateway: AiSessionGateway): AiSessionHandler {
      const builder = builders[mode];

      if (builder === undefined) {
        throw new Error(`No AI session handler registered for ${mode}.`);
      }

      return builder(gateway);
    },
  };
};
