export const editDistance = (first: string, second: string): number => {
  const distance = Array.from({ length: first.length + 1 }, (_, rowIndex) => {
    return Array.from({ length: second.length + 1 }, (_, columnIndex) => {
      if (rowIndex === 0) {
        return columnIndex;
      }

      if (columnIndex === 0) {
        return rowIndex;
      }

      return 0;
    });
  });

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      if (first[firstIndex - 1] === second[secondIndex - 1]) {
        distance[firstIndex][secondIndex] =
          distance[firstIndex - 1][secondIndex - 1];
        continue;
      }

      distance[firstIndex][secondIndex] =
        Math.min(
          distance[firstIndex - 1][secondIndex],
          distance[firstIndex][secondIndex - 1],
          distance[firstIndex - 1][secondIndex - 1],
        ) + 1;
    }
  }

  return distance[first.length][second.length];
};
