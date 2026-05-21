export const maxSumSubarrayOfSizeK = (
  values: number[],
  windowSize: number,
): number => {
  if (windowSize <= 0 || values.length < windowSize) {
    return 0;
  }
  let currentSum = 0;
  for (let index = 0; index < windowSize; index += 1) {
    currentSum += values[index];
  }
  let bestSum = currentSum;
  for (let index = windowSize; index < values.length; index += 1) {
    currentSum += values[index] - values[index - windowSize];
    if (currentSum > bestSum) {
      bestSum = currentSum;
    }
  }
  return bestSum;
};
