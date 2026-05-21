#!/usr/bin/env node

import { appendFileSync, writeSync } from "node:fs";
import { destroyAppDashboard } from "@/app/appDashboard";
import { buildCrashRecoveryOutput } from "@/app/runtime/dashboard/crashRecovery";
import { main } from "@/app/shell/main";
import { runShellSmokeMode } from "@/app/shell/smoke/startup";

const writeDebugCrash = (label: string, error: unknown): void => {
  if (process.env.PLAYGROUND_DEBUG_ERRORS !== "1") {
    return;
  }

  const message =
    error instanceof Error
      ? `${error.stack ?? error.message}`
      : JSON.stringify(error);

  appendFileSync(
    "/tmp/algorythmics-crash.log",
    `[${new Date().toISOString()}] ${label}\n${message}\n\n`,
  );
};

process.on("uncaughtException", (error) => {
  handleFatalRuntimeError("uncaughtException", error);
});

process.on("unhandledRejection", (error) => {
  handleFatalRuntimeError("unhandledRejection", error);
});

let fatalRuntimeErrorHandled = false;

const handleFatalRuntimeError = (label: string, error: unknown): void => {
  if (fatalRuntimeErrorHandled) {
    return;
  }

  fatalRuntimeErrorHandled = true;
  writeDebugCrash(label, error);
  destroyAppDashboard(error);
  writeSync(1, buildCrashRecoveryOutput(label, error));
  process.exitCode = 1;
  setImmediate(() => {
    process.exit(1);
  });
};

const runCli = async (): Promise<void> => {
  const handledBySmokeMode = await runShellSmokeMode();
  if (handledBySmokeMode) {
    return;
  }

  await main();
};

void runCli().catch((error: unknown) => {
  handleFatalRuntimeError("main.catch", error);
});
