const buildLongestPrefixSuffix = (pattern: string): number[] => {
  const longestPrefixSuffix = new Array<number>(pattern.length).fill(0);
  let prefixLength = 0;

  for (let index = 1; index < pattern.length; ) {
    if (pattern[index] === pattern[prefixLength]) {
      prefixLength += 1;
      longestPrefixSuffix[index] = prefixLength;
      index += 1;
      continue;
    }

    if (prefixLength === 0) {
      longestPrefixSuffix[index] = 0;
      index += 1;
      continue;
    }

    prefixLength = longestPrefixSuffix[prefixLength - 1];
  }

  return longestPrefixSuffix;
};

export const kmpStringMatching = (text: string, pattern: string): number => {
  if (pattern.length === 0) {
    return 0;
  }

  const longestPrefixSuffix = buildLongestPrefixSuffix(pattern);
  let textIndex = 0;
  let patternIndex = 0;

  while (textIndex < text.length) {
    if (text[textIndex] === pattern[patternIndex]) {
      textIndex += 1;
      patternIndex += 1;

      if (patternIndex === pattern.length) {
        return textIndex - pattern.length;
      }

      continue;
    }

    if (patternIndex === 0) {
      textIndex += 1;
      continue;
    }

    patternIndex = longestPrefixSuffix[patternIndex - 1];
  }

  return -1;
};
