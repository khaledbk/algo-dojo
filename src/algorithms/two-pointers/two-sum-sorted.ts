export const twoSumSorted = (
  sortedValues: number[],
  target: number,
): [number, number] | null => {
  let leftIndex = 0;
  let rightIndex = sortedValues.length - 1;
  while (leftIndex < rightIndex) {
    const currentSum = sortedValues[leftIndex] + sortedValues[rightIndex];
    if (currentSum === target) {
      return [leftIndex, rightIndex];
    }
    if (currentSum < target) {
      leftIndex += 1;
    } else {
      rightIndex -= 1;
    }
  }
  return null;
};
