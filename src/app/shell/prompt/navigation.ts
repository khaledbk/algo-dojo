const CONFIRMED_BACK_NAVIGATION_ANSWER = "__prompt_confirmed_back__";

type PromptBackNavigationState = "confirmed" | "requested" | "none";

export const createConfirmedBackNavigationAnswer = (): string => {
  return CONFIRMED_BACK_NAVIGATION_ANSWER;
};

export const isConfirmedBackNavigationAnswer = (value: string): boolean => {
  return value === CONFIRMED_BACK_NAVIGATION_ANSWER;
};

export const resolvePromptBackNavigation = (
  value: string,
  isBackCommand: (value: string) => boolean,
): PromptBackNavigationState => {
  if (isConfirmedBackNavigationAnswer(value)) {
    return "confirmed";
  }

  if (isBackCommand(value)) {
    return "requested";
  }

  return "none";
};
