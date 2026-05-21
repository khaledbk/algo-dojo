import assert from "node:assert/strict";
import test from "node:test";
import {
  createDemoContext,
  resolvePromptSelectionExitConfirmation,
} from "@/app/shell/prompt/context";
import { DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION } from "@/app/dashboard/shared/navigationPolicy";
import {
  createConfirmedBackNavigationAnswer,
  resolvePromptBackNavigation,
} from "@/app/shell/prompt/navigation";

test("confirmed back navigation stays distinguishable from a fresh back request", () => {
  const requestedBack = (value: string): boolean => value === "b";

  assert.equal(
    resolvePromptBackNavigation(
      createConfirmedBackNavigationAnswer(),
      requestedBack,
    ),
    "confirmed",
  );
  assert.equal(resolvePromptBackNavigation("b", requestedBack), "requested");
  assert.equal(
    resolvePromptBackNavigation("candidate answer", requestedBack),
    "none",
  );
});

test("demo context still treats a confirmed back answer as back navigation", () => {
  const context = createDemoContext();

  assert.equal(
    context.isBackCommand(createConfirmedBackNavigationAnswer()),
    true,
  );
  assert.equal(context.isBackCommand("b"), false);
});

test("prompt selection exit confirmation falls back to the playground contract", () => {
  assert.deepEqual(
    resolvePromptSelectionExitConfirmation(undefined),
    DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
  );

  assert.deepEqual(
    resolvePromptSelectionExitConfirmation({
      message: "Leave this session?",
      confirmLabel: "Yes",
      cancelLabel: "No",
    }),
    {
      message: "Leave this session?",
      confirmLabel: "Yes",
      cancelLabel: "No",
    },
  );
});
