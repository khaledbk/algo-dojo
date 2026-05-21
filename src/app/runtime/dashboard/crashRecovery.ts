const TERMINAL_RESET_SEQUENCE = [
  "\u001b[0m",
  "\u001b[r",
  "\u001b[?25h",
  "\u001b[?1049l",
  "\u001b[?2004l",
  "\u001b[?1000l",
  "\u001b[?1002l",
  "\u001b[?1003l",
  "\u001b[?1005l",
  "\u001b[?1006l",
].join("");

const stringifyFatalError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.stack ?? error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  try {
    return JSON.stringify(error, null, 2);
  } catch {
    return String(error);
  }
};

export const buildCrashRecoveryReset = (): string => {
  return TERMINAL_RESET_SEQUENCE;
};

export const formatFatalRuntimeReport = (
  label: string,
  error: unknown,
): string => {
  return [
    "",
    `Algorythmics crashed during ${label}.`,
    "",
    stringifyFatalError(error),
    "",
  ].join("\n");
};

export const buildCrashRecoveryOutput = (
  label: string,
  error: unknown,
): string => {
  return `${buildCrashRecoveryReset()}${formatFatalRuntimeReport(label, error)}`;
};
