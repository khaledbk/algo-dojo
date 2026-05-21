export const longestIncreasingSubsequence = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }
  const tails: number[] = [];
  for (const value of values) {
    let leftIndex = 0;
    let rightIndex = tails.length;
    while (leftIndex < rightIndex) {
      const middleIndex = Math.floor((leftIndex + rightIndex) / 2);
      if (tails[middleIndex] < value) {
        leftIndex = middleIndex + 1;
      } else {
        rightIndex = middleIndex;
      }
    }
    tails[leftIndex] = value;
  }
  return tails.length;
};
