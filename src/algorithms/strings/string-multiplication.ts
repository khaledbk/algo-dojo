export const stringMultiplication = (left: string, right: string): string => {
  if (left === "0" || right === "0") {
    return "0";
  }

  const digits = new Array<number>(left.length + right.length).fill(0);

  for (let leftIndex = left.length - 1; leftIndex >= 0; leftIndex -= 1) {
    for (let rightIndex = right.length - 1; rightIndex >= 0; rightIndex -= 1) {
      const product =
        Number(left[leftIndex]) * Number(right[rightIndex]) +
        digits[leftIndex + rightIndex + 1];

      digits[leftIndex + rightIndex + 1] = product % 10;
      digits[leftIndex + rightIndex] += Math.floor(product / 10);
    }
  }

  while (digits[0] === 0) {
    digits.shift();
  }

  return digits.join("");
};
