export const bubbleSort = (values: number[]): number[] => {
  for (let end = values.length - 1; end > 0; end -= 1) {
    let swapped = false;

    for (let index = 0; index < end; index += 1) {
      if (values[index] > values[index + 1]) {
        const temporary = values[index];
        values[index] = values[index + 1];
        values[index + 1] = temporary;
        swapped = true;
      }
    }

    if (!swapped) break;
  }

  return values;
};

export const bsort = bubbleSort;
