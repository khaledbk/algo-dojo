// Universal Sliding Window template (re-implemented from common problem-solving patterns).
// Adapt by filling in: (1) what to track in the window, (2) when the window is "valid",
// (3) how to update the answer.

export const slidingWindowTemplate = <Result>(
  source: string,
  isValid: (windowState: Map<string, number>) => boolean,
  computeAnswer: (
    windowState: Map<string, number>,
    leftIndex: number,
    rightIndex: number,
    currentBest: Result,
  ) => Result,
  initialAnswer: Result,
): Result => {
  const windowState = new Map<string, number>();
  let leftIndex = 0;
  let answer = initialAnswer;

  for (let rightIndex = 0; rightIndex < source.length; rightIndex += 1) {
    const incoming = source[rightIndex];
    windowState.set(incoming, (windowState.get(incoming) ?? 0) + 1);

    while (!isValid(windowState) && leftIndex <= rightIndex) {
      const outgoing = source[leftIndex];
      const remaining = (windowState.get(outgoing) ?? 1) - 1;
      if (remaining === 0) {
        windowState.delete(outgoing);
      } else {
        windowState.set(outgoing, remaining);
      }
      leftIndex += 1;
    }

    answer = computeAnswer(windowState, leftIndex, rightIndex, answer);
  }

  return answer;
};
