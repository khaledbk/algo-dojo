export const quickSort = (values: number[]): number[] => {
  quickSortRange(values, 0, values.length - 1);
  return values;
};

const quickSortRange = (values: number[], low: number, high: number): void => {
  if (low >= high) return;

  const pivotIndex = partition(values, low, high);

  quickSortRange(values, low, pivotIndex - 1);
  quickSortRange(values, pivotIndex + 1, high);
};

const partition = (values: number[], low: number, high: number): number => {
  const pivot = values[high];
  let storeIndex = low;

  for (let index = low; index < high; index += 1) {
    if (values[index] <= pivot) {
      swap(values, index, storeIndex);
      storeIndex += 1;
    }
  }

  swap(values, storeIndex, high);
  return storeIndex;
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
