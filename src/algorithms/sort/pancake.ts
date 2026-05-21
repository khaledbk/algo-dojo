/**
 * Pancake Sort — sort.
 * Sorts an array using only prefix reversals (flips).
 */
export function pancakeSort(values: number[]): number[] {
  const flip = (end: number) => {
    let i = 0;
    let j = end;
    while (i < j) {
      const temp = values[i];
      values[i] = values[j];
      values[j] = temp;
      i++;
      j--;
    }
  };

  for (let currSize = values.length; currSize > 1; currSize--) {
    let maxIdx = 0;
    for (let i = 1; i < currSize; i++) {
      if (values[i] > values[maxIdx]) {
        maxIdx = i;
      }
    }

    if (maxIdx !== currSize - 1) {
      if (maxIdx !== 0) {
        flip(maxIdx);
      }
      flip(currSize - 1);
    }
  }

  return values;
}
