export const binarySearch = (values: number[], target: number): number => {
  let leftIndex = 0;
  let rightIndex = values.length - 1;

  while (leftIndex <= rightIndex) {
    const middleIndex = Math.floor((leftIndex + rightIndex) / 2);
    const middleValue = values[middleIndex];

    if (middleValue === target) return middleIndex;

    if (middleValue < target) {
      leftIndex = middleIndex + 1;
    } else {
      rightIndex = middleIndex - 1;
    }
  }

  return -1;
};
