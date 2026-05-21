export const getSessionFeedback = (scoreRatio: number): string => {
  if (scoreRatio >= 0.99) {
    return "Perfect score. You are operating at top-tier practice level.";
  }

  if (scoreRatio >= 0.85) {
    return "Very strong run. A quick review of the missed points should close the gap.";
  }

  if (scoreRatio >= 0.7) {
    return "Solid score. You still have a few weak spots worth revisiting before the next run.";
  }

  if (scoreRatio >= 0.5) {
    return "Useful practice run. The base is there, but the recall is still uneven.";
  }

  return "This one hurt a bit, which is useful. Review the explanations, then run it again while the gaps are fresh.";
};

export const getAttemptMultiplier = (attemptNumber: number): number => {
  switch (attemptNumber) {
    case 1:
      return 1;
    case 2:
      return 0.7;
    case 3:
      return 0.4;
    default:
      return 0;
  }
};
