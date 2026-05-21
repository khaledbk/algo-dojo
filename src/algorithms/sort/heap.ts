export const heapSort = (values: number[]): number[] => {
  for (let index = Math.floor(values.length / 2) - 1; index >= 0; index -= 1) {
    heapify(values, values.length, index);
  }

  for (let end = values.length - 1; end > 0; end -= 1) {
    swap(values, 0, end);
    heapify(values, end, 0);
  }

  return values;
};

const heapify = (
  values: number[],
  heapSize: number,
  rootIndex: number,
): void => {
  let largestIndex = rootIndex;
  const leftChildIndex = 2 * rootIndex + 1;
  const rightChildIndex = 2 * rootIndex + 2;

  if (
    leftChildIndex < heapSize &&
    values[leftChildIndex] > values[largestIndex]
  ) {
    largestIndex = leftChildIndex;
  }

  if (
    rightChildIndex < heapSize &&
    values[rightChildIndex] > values[largestIndex]
  ) {
    largestIndex = rightChildIndex;
  }

  if (largestIndex !== rootIndex) {
    swap(values, rootIndex, largestIndex);
    heapify(values, heapSize, largestIndex);
  }
};

const swap = (
  values: number[],
  leftIndex: number,
  rightIndex: number,
): void => {
  const temporary = values[leftIndex];
  values[leftIndex] = values[rightIndex];
  values[rightIndex] = temporary;
};
