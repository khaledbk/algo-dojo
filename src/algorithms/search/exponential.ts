import { binarySearch } from "@/algorithms/search/binary";

export const exponentialSearch = (values: number[], target: number): number => {
  if (values.length === 0) return -1;
  if (values[0] === target) return 0;

  let bound = 1;
  while (bound < values.length && values[bound] < target) {
    bound *= 2;
  }

  const leftIndex = Math.floor(bound / 2);
  const rightIndex = Math.min(bound, values.length - 1);
  const searchSlice = values.slice(leftIndex, rightIndex + 1);
  const localIndex = binarySearch(searchSlice, target);

  if (localIndex === -1) return -1;
  return leftIndex + localIndex;
};
