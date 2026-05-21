export const longestSubstringWithoutRepeat = (text: string): number => {
  const lastSeenIndex = new Map<string, number>();
  let leftIndex = 0;
  let bestLength = 0;
  for (let rightIndex = 0; rightIndex < text.length; rightIndex += 1) {
    const character = text[rightIndex];
    const previousIndex = lastSeenIndex.get(character);
    if (previousIndex !== undefined && previousIndex >= leftIndex) {
      leftIndex = previousIndex + 1;
    }
    lastSeenIndex.set(character, rightIndex);
    bestLength = Math.max(bestLength, rightIndex - leftIndex + 1);
  }
  return bestLength;
};
