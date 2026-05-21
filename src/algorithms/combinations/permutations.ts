export const permutations = (values: number[]): number[][] => {
  const result: number[][] = [];
  const current: number[] = [];
  const used = Array<boolean>(values.length).fill(false);

  const backtrack = (): void => {
    if (current.length === values.length) {
      result.push([...current]);
      return;
    }

    for (let index = 0; index < values.length; index += 1) {
      if (used[index]) {
        continue;
      }

      used[index] = true;
      current.push(values[index]);
      backtrack();
      current.pop();
      used[index] = false;
    }
  };

  backtrack();

  return result;
};
