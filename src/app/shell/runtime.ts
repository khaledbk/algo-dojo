import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { setTimeout as delay } from "node:timers/promises";

let pipedLineReader: ReturnType<typeof createInterface> | undefined;
let pipedLineIterator: AsyncIterator<string> | undefined;

export const supportsRawTerminal = (): boolean => {
  return (
    output.isTTY === true &&
    typeof (input as NodeJS.ReadStream).setRawMode === "function"
  );
};

export const askLine = async (question: string): Promise<string> => {
  if (!input.isTTY) {
    output.write(question);

    if (pipedLineIterator === undefined) {
      pipedLineReader = createInterface({
        input,
        crlfDelay: Infinity,
      });
      pipedLineIterator = pipedLineReader[Symbol.asyncIterator]();
    }

    const nextLine = await pipedLineIterator.next();
    const answer = nextLine.done ? "" : nextLine.value;

    output.write(`${answer}\n`);

    if (nextLine.done) {
      pipedLineReader?.close();
      pipedLineReader = undefined;
      pipedLineIterator = undefined;
    }

    return answer;
  }

  const lineReader = createInterface({ input, output });

  try {
    return await lineReader.question(question);
  } finally {
    lineReader.close();
  }
};

export const wait = (ms: number): Promise<void> => {
  return delay(ms).then(() => undefined);
};
