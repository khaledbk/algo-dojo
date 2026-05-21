export const coinChange = (coins: number[], amount: number): number => {
  const sentinel = amount + 1;
  const minCoins = new Array<number>(amount + 1).fill(sentinel);
  minCoins[0] = 0;
  for (let target = 1; target <= amount; target += 1) {
    for (const coin of coins) {
      if (coin <= target && minCoins[target - coin] + 1 < minCoins[target]) {
        minCoins[target] = minCoins[target - coin] + 1;
      }
    }
  }
  return minCoins[amount] === sentinel ? -1 : minCoins[amount];
};
