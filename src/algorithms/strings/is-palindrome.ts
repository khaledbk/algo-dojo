export const isPalindrome = (text: string): boolean => {
  let leftIndex = 0;
  let rightIndex = text.length - 1;
  while (leftIndex < rightIndex) {
    if (text[leftIndex] !== text[rightIndex]) {
      return false;
    }
    leftIndex += 1;
    rightIndex -= 1;
  }
  return true;
};
