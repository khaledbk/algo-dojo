export const threeSum = (values: number[]): number[][] => {
  const sortedValues = [...values].sort((left, right) => left - right);
  const triplets: number[][] = [];

  for (
    let pivotIndex = 0;
    pivotIndex < sortedValues.length - 2;
    pivotIndex += 1
  ) {
    if (
      pivotIndex > 0 &&
      sortedValues[pivotIndex] === sortedValues[pivotIndex - 1]
    ) {
      continue;
    }

    let leftIndex = pivotIndex + 1;
    let rightIndex = sortedValues.length - 1;

    while (leftIndex < rightIndex) {
      const total =
        sortedValues[pivotIndex] +
        sortedValues[leftIndex] +
        sortedValues[rightIndex];

      if (total === 0) {
        triplets.push([
          sortedValues[pivotIndex],
          sortedValues[leftIndex],
          sortedValues[rightIndex],
        ]);
        do {
          leftIndex += 1;
        } while (
          leftIndex < rightIndex &&
          sortedValues[leftIndex] === sortedValues[leftIndex - 1]
        );
        do {
          rightIndex -= 1;
        } while (
          leftIndex < rightIndex &&
          sortedValues[rightIndex] === sortedValues[rightIndex + 1]
        );
      } else if (total < 0) {
        leftIndex += 1;
      } else {
        rightIndex -= 1;
      }
    }
  }

  return triplets;
};
