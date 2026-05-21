export const subsets = (values: number[]): number[][] => {
  const result: number[][] = [];
  const current: number[] = [];

  const backtrack = (index: number): void => {
    if (index === values.length) {
      result.push([...current]);
      return;
    }

    backtrack(index + 1);

    current.push(values[index]);
    backtrack(index + 1);
    current.pop();
  };

  backtrack(0);

  return result;
};
