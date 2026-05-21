import { Stack } from "@/data-structures/stacks/stack";

export type StackExample = {
  pushedValues: number[];
  poppedValues: number[];
  remainingValues: number[];
  topValue: number | undefined;
};

export const createStackExample = (size: number): StackExample => {
  const stack = new Stack<number>();

  for (let value = 1; value <= size; value += 1) {
    stack.push(value);
  }

  const poppedValues: number[] = [];
  const popCount = Math.max(1, Math.floor(size / 3));

  for (let count = 0; count < popCount; count += 1) {
    const value = stack.pop();
    if (value !== undefined) {
      poppedValues.push(value);
    }
  }

  return {
    pushedValues: Array.from({ length: size }, (_, index) => index + 1),
    poppedValues,
    remainingValues: stack.values(),
    topValue: stack.peek(),
  };
};
