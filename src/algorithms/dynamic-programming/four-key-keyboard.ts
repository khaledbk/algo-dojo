export const fourKeyKeyboard = (keystrokes: number): number => {
  const maxCharacters = new Array<number>(keystrokes + 1).fill(0);

  for (let total = 1; total <= keystrokes; total += 1) {
    maxCharacters[total] = maxCharacters[total - 1] + 1;

    for (let split = 2; split < total; split += 1) {
      maxCharacters[total] = Math.max(
        maxCharacters[total],
        maxCharacters[split - 2] * (total - split + 1),
      );
    }
  }

  return maxCharacters[keystrokes];
};
