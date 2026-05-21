export const longestCommonPrefix = (words: string[]): string => {
  if (words.length === 0) {
    return "";
  }
  let prefix = words[0];
  for (let index = 1; index < words.length; index += 1) {
    while (words[index].indexOf(prefix) !== 0) {
      prefix = prefix.slice(0, -1);
      if (prefix.length === 0) {
        return "";
      }
    }
  }
  return prefix;
};
