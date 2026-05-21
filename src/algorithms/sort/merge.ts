export const mergeSort = (values: number[]): number[] => {
  if (values.length <= 1) return values;

  const buffer: number[] = new Array(values.length);

  const mergeSortRange = (left: number, right: number): void => {
    if (left >= right) return;

    const middle = Math.floor((left + right) / 2);

    mergeSortRange(left, middle);
    mergeSortRange(middle + 1, right);

    let leftIndex = left;
    let rightIndex = middle + 1;
    let bufferIndex = left;

    while (leftIndex <= middle && rightIndex <= right) {
      if (values[leftIndex] <= values[rightIndex]) {
        buffer[bufferIndex] = values[leftIndex];
        leftIndex += 1;
      } else {
        buffer[bufferIndex] = values[rightIndex];
        rightIndex += 1;
      }

      bufferIndex += 1;
    }

    while (leftIndex <= middle) {
      buffer[bufferIndex] = values[leftIndex];
      leftIndex += 1;
      bufferIndex += 1;
    }

    while (rightIndex <= right) {
      buffer[bufferIndex] = values[rightIndex];
      rightIndex += 1;
      bufferIndex += 1;
    }

    for (let index = left; index <= right; index += 1) {
      values[index] = buffer[index];
    }
  };

  mergeSortRange(0, values.length - 1);

  return values;
};
