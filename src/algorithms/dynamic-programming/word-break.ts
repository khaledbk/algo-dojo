export const wordBreak = (text: string, dictionary: string[]): boolean => {
  const reachable = new Array<boolean>(text.length + 1).fill(false);
  reachable[0] = true;

  for (let end = 1; end <= text.length; end += 1) {
    for (const word of dictionary) {
      const start = end - word.length;

      if (start < 0 || !reachable[start]) {
        continue;
      }

      if (text.slice(start, end) === word) {
        reachable[end] = true;
        break;
      }
    }
  }

  return reachable[text.length];
};
