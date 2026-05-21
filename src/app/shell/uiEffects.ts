import chalkAnimation from "chalk-animation";
import ora from "ora";
import { formatBanner, theme } from "@/utils/terminalTheme";
import {
  formatContentLoadSummary,
  UI_TIMINGS,
  WELCOME_SCREEN_COPY,
} from "@/app/constants/ui";
import { supportsRawTerminal, wait } from "@/app/shell/runtime";

const showLoadingState = async (
  loadingText: string,
  successText: string,
  delayMs: number = UI_TIMINGS.loadingDelayMs,
): Promise<void> => {
  const spinner = ora({ text: loadingText, spinner: "dots" }).start();

  await wait(delayMs);
  spinner.succeed(successText);
};

export const showWelcomeScreen = async (
  options?: {
    quizModuleCount: number;
    quizQuestionCount: number;
    assessmentModuleCount: number;
    assessmentQuestionCount: number;
  },
  screenOptions?: {
    skipLoadingState?: boolean;
  },
): Promise<void> => {
  if (screenOptions?.skipLoadingState !== true) {
    await showLoadingState(
      WELCOME_SCREEN_COPY.loadingText,
      WELCOME_SCREEN_COPY.readyText,
      UI_TIMINGS.startupSpinnerDelayMs,
    );
  }

  if (supportsRawTerminal()) {
    return;
  }

  const animation = chalkAnimation.rainbow(WELCOME_SCREEN_COPY.title);

  await wait(UI_TIMINGS.startupAnimationDelayMs);
  animation.stop();

  console.log(
    `\n${formatBanner(WELCOME_SCREEN_COPY.title, WELCOME_SCREEN_COPY.subtitle)}`,
  );
  console.log(theme.subdued(WELCOME_SCREEN_COPY.guidance));
  if (options !== undefined) {
    console.log(theme.subdued(formatContentLoadSummary(options)));
  }
};
