export const linearSearch = (values: number[], target: number): number => {
  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === target) return index;
  }

  return -1;
};
