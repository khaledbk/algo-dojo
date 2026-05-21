export const regularExpressionMatching = (
  text: string,
  pattern: string,
): boolean => {
  const matches = Array.from({ length: text.length + 1 }, () => {
    return new Array<boolean>(pattern.length + 1).fill(false);
  });
  matches[0][0] = true;

  for (
    let patternIndex = 2;
    patternIndex <= pattern.length;
    patternIndex += 1
  ) {
    if (pattern[patternIndex - 1] === "*") {
      matches[0][patternIndex] = matches[0][patternIndex - 2];
    }
  }

  for (let textIndex = 1; textIndex <= text.length; textIndex += 1) {
    for (
      let patternIndex = 1;
      patternIndex <= pattern.length;
      patternIndex += 1
    ) {
      const token = pattern[patternIndex - 1];

      if (token === "." || token === text[textIndex - 1]) {
        matches[textIndex][patternIndex] =
          matches[textIndex - 1][patternIndex - 1];
        continue;
      }

      if (token !== "*") {
        continue;
      }

      matches[textIndex][patternIndex] = matches[textIndex][patternIndex - 2];

      const previousToken = pattern[patternIndex - 2];
      if (previousToken === "." || previousToken === text[textIndex - 1]) {
        matches[textIndex][patternIndex] ||=
          matches[textIndex - 1][patternIndex];
      }
    }
  }

  return matches[text.length][pattern.length];
};
