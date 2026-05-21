import {
  createPlaygroundExitSignal,
  DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION,
} from "@/app/dashboard/shared/navigationPolicy";
import { SHELL_COPY } from "@/app/constants/shell";
import {
  createConfirmedBackNavigationAnswer,
  isConfirmedBackNavigationAnswer,
} from "@/app/shell/prompt/navigation";
import type {
  ConfirmActionOptions,
  DemoContext,
  PromptQuestionOptions,
  PromptSelectionOptions,
  SelectOption,
  TranscriptSpeed,
} from "@/app/types/demo";
import { askLine } from "@/app/shell/runtime";
import { getAppDashboard } from "@/app/appDashboard";

const normalizeChoice = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
};

const isLegacyBackInput = (value: string): boolean => {
  const normalized = normalizeChoice(value);
  return normalized === "b" || normalized === "back" || normalized === "0";
};

const isBackCommand = (value: string): boolean => {
  return isConfirmedBackNavigationAnswer(value);
};

export const resolvePromptSelectionExitConfirmation = (
  exitConfirmation: ConfirmActionOptions | undefined,
): ConfirmActionOptions => {
  return exitConfirmation ?? DASHBOARD_PLAYGROUND_EXIT_CONFIRMATION;
};

export const createDemoContext = (
  transcriptSpeed: TranscriptSpeed = "slow",
): DemoContext => {
  const exitConfirmationStack: ConfirmActionOptions[] = [];

  const getActiveExitConfirmation = (): ConfirmActionOptions | undefined => {
    return exitConfirmationStack.at(-1);
  };

  const confirmAction = async (
    message: string,
    options?: Omit<ConfirmActionOptions, "message">,
  ): Promise<boolean> => {
    const dashboard = getAppDashboard();

    if (dashboard !== undefined && dashboard.available) {
      return dashboard.confirmAction(message, options);
    }

    const confirmLabel = options?.confirmLabel ?? "yes";
    const answer = await askLine(
      `${message}\nType '${confirmLabel}' to confirm, or press Enter to stay.\n> `,
    );

    return normalizeChoice(answer) === normalizeChoice(confirmLabel);
  };

  const confirmExit = async (): Promise<boolean> => {
    const exitConfirmation = getActiveExitConfirmation();

    if (exitConfirmation === undefined) {
      return true;
    }

    return confirmAction(exitConfirmation.message, {
      confirmLabel: exitConfirmation.confirmLabel,
      cancelLabel: exitConfirmation.cancelLabel,
    });
  };

  const resolvePromptPlaceholder = (
    question: string,
    options?: PromptQuestionOptions,
  ): string => {
    if (options?.placeholder !== undefined) {
      return options.placeholder;
    }

    if (/press enter/i.test(question)) {
      return "press enter";
    }

    if (options?.multiline === true) {
      return "Type your answer here...";
    }

    if (
      options?.inputLabel !== undefined &&
      options.inputLabel.trim().length > 0
    ) {
      return `Enter ${options.inputLabel.trim().toLowerCase()}...`;
    }

    return "Enter a value...";
  };

  return {
    askQuestion: async (
      question: string,
      options?: PromptQuestionOptions,
    ): Promise<string> => {
      const dashboard = getAppDashboard();

      if (dashboard !== undefined && dashboard.available) {
        while (true) {
          const answer = await dashboard.promptText(question, {
            backLabel: SHELL_COPY.promptBackLabel,
            hint: options?.hint ?? SHELL_COPY.promptHint,
            placeholder: resolvePromptPlaceholder(question, options),
            multiline: options?.multiline,
            minRows: options?.minRows,
            preserveMainText: options?.preserveMainText,
            scrollMainTextWithArrows: options?.scrollMainTextWithArrows,
            inputLabel: options?.inputLabel,
          });
          if (answer === "back") {
            if (!(await confirmExit())) {
              continue;
            }
            return createConfirmedBackNavigationAnswer();
          }
          return answer;
        }
      }

      while (true) {
        const answer = await askLine(`${question}\n> `);

        if (!isLegacyBackInput(answer)) {
          return answer;
        }

        if (!(await confirmExit())) {
          continue;
        }

        return createConfirmedBackNavigationAnswer();
      }
    },
    confirmAction,
    confirmExit,
    hasExitConfirmation: () => getActiveExitConfirmation() !== undefined,
    isBackCommand,
    normalizeChoice,
    transcriptSpeed,
    promptForSelection: async <T extends SelectOption>(
      title: string,
      options: T[],
      navigation?: Pick<
        PromptSelectionOptions,
        "backLabel" | "headerNote" | "preserveSidePane"
      >,
    ): Promise<T | "back"> => {
      const dashboard = getAppDashboard();
      const selectionExitConfirmation = resolvePromptSelectionExitConfirmation(
        getActiveExitConfirmation(),
      );

      if (dashboard !== undefined && dashboard.available) {
        const items = options.map((option) => {
          return {
            key: option.key,
            label: option.label,
            hint: option.hint,
            details: option.details ?? SHELL_COPY.promptSelectionDetail,
            lead: option.lead,
          };
        });
        while (true) {
          const choice = await dashboard.showMenu(title, items, {
            backLabel: navigation?.backLabel,
            confirmExit: selectionExitConfirmation,
            headerNote: navigation?.headerNote,
            preserveSidePane: navigation?.preserveSidePane,
          });
          if (choice === "exit") {
            throw createPlaygroundExitSignal();
          }
          if (choice === "back") {
            if (!(await confirmExit())) {
              continue;
            }
            return "back";
          }
          const matched = options.find((option) => option.key === choice.key);
          return matched ?? "back";
        }
      }

      while (true) {
        console.log(`\n${title}`);
        for (const [index, option] of options.entries()) {
          console.log(`${index + 1}. ${option.label}`);
        }
        const answer = (await askLine("> ")).trim();
        if (isLegacyBackInput(answer)) {
          if (!(await confirmExit())) {
            continue;
          }
          return "back";
        }
        const numericChoice = Number(answer);
        if (
          Number.isInteger(numericChoice) &&
          numericChoice >= 1 &&
          numericChoice <= options.length
        ) {
          return options[numericChoice - 1];
        }
        const normalizedAnswer = normalizeChoice(answer);
        const matched = options.find((option) => {
          return (
            normalizeChoice(option.key) === normalizedAnswer ||
            normalizeChoice(option.label) === normalizedAnswer
          );
        });
        if (matched !== undefined) {
          return matched;
        }
        console.log(SHELL_COPY.promptInvalidChoice);
      }
    },
    withExitConfirmation: async <T>(
      confirmation: ConfirmActionOptions,
      run: () => Promise<T>,
    ): Promise<T> => {
      exitConfirmationStack.push(confirmation);
      try {
        return await run();
      } finally {
        exitConfirmationStack.pop();
      }
    },
  };
};
