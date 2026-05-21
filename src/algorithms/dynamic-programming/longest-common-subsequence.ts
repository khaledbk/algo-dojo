export const longestCommonSubsequence = (
  first: string,
  second: string,
): number => {
  const longest = Array.from({ length: first.length + 1 }, () => {
    return new Array<number>(second.length + 1).fill(0);
  });

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      if (first[firstIndex - 1] === second[secondIndex - 1]) {
        longest[firstIndex][secondIndex] =
          longest[firstIndex - 1][secondIndex - 1] + 1;
        continue;
      }

      longest[firstIndex][secondIndex] = Math.max(
        longest[firstIndex - 1][secondIndex],
        longest[firstIndex][secondIndex - 1],
      );
    }
  }

  return longest[first.length][second.length];
};
