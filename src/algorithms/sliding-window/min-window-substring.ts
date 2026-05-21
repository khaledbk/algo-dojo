export const minWindowSubstring = (source: string, target: string): string => {
  if (target.length === 0 || source.length < target.length) {
    return "";
  }

  const need = new Map<string, number>();
  for (const character of target) {
    need.set(character, (need.get(character) ?? 0) + 1);
  }

  const have = new Map<string, number>();
  let satisfied = 0;
  const required = need.size;
  let leftIndex = 0;
  let bestStart = -1;
  let bestLength = Number.POSITIVE_INFINITY;

  for (let rightIndex = 0; rightIndex < source.length; rightIndex += 1) {
    const incoming = source[rightIndex];
    if (need.has(incoming)) {
      const updated = (have.get(incoming) ?? 0) + 1;
      have.set(incoming, updated);
      if (updated === need.get(incoming)) {
        satisfied += 1;
      }
    }

    while (satisfied === required) {
      const windowLength = rightIndex - leftIndex + 1;
      if (windowLength < bestLength) {
        bestLength = windowLength;
        bestStart = leftIndex;
      }
      const outgoing = source[leftIndex];
      if (need.has(outgoing)) {
        const updated = (have.get(outgoing) ?? 0) - 1;
        have.set(outgoing, updated);
        if (updated < (need.get(outgoing) ?? 0)) {
          satisfied -= 1;
        }
      }
      leftIndex += 1;
    }
  }

  return bestStart === -1
    ? ""
    : source.slice(bestStart, bestStart + bestLength);
};
