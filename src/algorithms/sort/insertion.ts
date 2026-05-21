export const insertionSort = (values: number[]): number[] => {
  for (let index = 1; index < values.length; index += 1) {
    const currentValue = values[index];
    let previousIndex = index - 1;

    while (previousIndex >= 0 && values[previousIndex] > currentValue) {
      values[previousIndex + 1] = values[previousIndex];
      previousIndex -= 1;
    }

    values[previousIndex + 1] = currentValue;
  }

  return values;
};

export const insertion = insertionSort;
export const insrt = insertionSort;
