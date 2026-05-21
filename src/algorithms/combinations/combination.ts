export const combinationSum = (
  candidates: number[],
  target: number,
): number[][] => {
  const sortedCandidates = [...candidates].sort((left, right) => left - right);
  const result: number[][] = [];

  const backtrack = (
    remaining: number,
    start: number,
    path: number[],
  ): void => {
    if (remaining < 0) {
      return;
    }

    if (remaining === 0) {
      result.push([...path]);
      return;
    }

    for (let index = start; index < sortedCandidates.length; index += 1) {
      const candidate = sortedCandidates[index];

      if (candidate > remaining) {
        break;
      }

      path.push(candidate);
      backtrack(remaining - candidate, index, path);
      path.pop();
    }
  };

  backtrack(target, 0, []);

  return result;
};
