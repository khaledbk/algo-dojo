export const reverseString = (text: string): string => {
  const characters = [...text];
  let leftIndex = 0;
  let rightIndex = characters.length - 1;
  while (leftIndex < rightIndex) {
    const temporary = characters[leftIndex];
    characters[leftIndex] = characters[rightIndex];
    characters[rightIndex] = temporary;
    leftIndex += 1;
    rightIndex -= 1;
  }
  return characters.join("");
};
