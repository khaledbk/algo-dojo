export const removeDuplicates = (sortedValues: number[]): number => {
  if (sortedValues.length === 0) {
    return 0;
  }
  let writeIndex = 1;
  for (let readIndex = 1; readIndex < sortedValues.length; readIndex += 1) {
    if (sortedValues[readIndex] !== sortedValues[readIndex - 1]) {
      sortedValues[writeIndex] = sortedValues[readIndex];
      writeIndex += 1;
    }
  }
  return writeIndex;
};
