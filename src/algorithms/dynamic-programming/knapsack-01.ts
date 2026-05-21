export type Knapsack01Item = { weight: number; value: number };

export const knapsack01 = (
  items: Knapsack01Item[],
  capacity: number,
): number => {
  const bestValue = new Array<number>(capacity + 1).fill(0);
  for (const item of items) {
    for (let weight = capacity; weight >= item.weight; weight -= 1) {
      const candidate = bestValue[weight - item.weight] + item.value;
      if (candidate > bestValue[weight]) {
        bestValue[weight] = candidate;
      }
    }
  }
  return bestValue[capacity];
};
