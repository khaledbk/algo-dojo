export const jumpSearch = (values: number[], target: number): number => {
  const length = values.length;

  if (length === 0) return -1;

  const stepSize = Math.max(1, Math.floor(Math.sqrt(length)));
  let previous = 0;
  let next = stepSize;

  while (previous < length && values[Math.min(next, length) - 1] < target) {
    previous = next;
    next += stepSize;
    if (previous >= length) return -1;
  }

  for (let index = previous; index < Math.min(next, length); index += 1) {
    if (values[index] === target) return index;
  }

  return -1;
};
