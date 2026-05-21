export const selectionSort = (values: number[]): number[] => {
  for (let start = 0; start < values.length - 1; start += 1) {
    let smallestIndex = start;

    for (let index = start + 1; index < values.length; index += 1) {
      if (values[index] < values[smallestIndex]) {
        smallestIndex = index;
      }
    }

    const temporary = values[start];
    values[start] = values[smallestIndex];
    values[smallestIndex] = temporary;
  }

  return values;
};

export const selection = selectionSort;
export const slct = selectionSort;
