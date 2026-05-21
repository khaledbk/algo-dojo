export const fibonacciMemo = (
  index: number,
  cache: Map<number, number> = new Map(),
): number => {
  if (index < 2) {
    return index;
  }
  const cached = cache.get(index);
  if (cached !== undefined) {
    return cached;
  }
  const result =
    fibonacciMemo(index - 1, cache) + fibonacciMemo(index - 2, cache);
  cache.set(index, result);
  return result;
};
