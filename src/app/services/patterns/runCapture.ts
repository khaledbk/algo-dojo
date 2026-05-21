import { format } from "node:util";

type ConsoleMethod = (...parts: unknown[]) => void;

type CapturedRun<TResult> = {
  result: TResult;
  lines: string[];
};

const collectLines = (parts: unknown[]): string[] => {
  return format(...parts)
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);
};

export const captureConsoleRun = async <TResult>(
  run: () => Promise<TResult>,
): Promise<CapturedRun<TResult>> => {
  const lines: string[] = [];
  const originalLog = console.log;
  const originalInfo = console.info;
  const originalWarn = console.warn;
  const originalError = console.error;

  const wrap = (writer: ConsoleMethod): ConsoleMethod => {
    return (...parts: unknown[]) => {
      lines.push(...collectLines(parts));
      writer(...parts);
    };
  };

  console.log = wrap(originalLog);
  console.info = wrap(originalInfo);
  console.warn = wrap(originalWarn);
  console.error = wrap(originalError);

  try {
    return {
      result: await run(),
      lines,
    };
  } finally {
    console.log = originalLog;
    console.info = originalInfo;
    console.warn = originalWarn;
    console.error = originalError;
  }
};
