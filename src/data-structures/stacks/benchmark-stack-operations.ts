import { Stack } from "@/data-structures/stacks/stack";

export const benchmarkStackOperations = (size: number): void => {
  const stack = new Stack<number>();
  for (let value = 0; value < size; value += 1) {
    stack.push(value);
  }
  for (let value = 0; value < size; value += 1) {
    stack.pop();
  }
};
