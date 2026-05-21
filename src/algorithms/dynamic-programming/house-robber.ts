export const houseRobber = (houses: number[]): number => {
  let previousTwo = 0;
  let previousOne = 0;

  for (const money of houses) {
    const next = Math.max(previousOne, previousTwo + money);
    previousTwo = previousOne;
    previousOne = next;
  }

  return previousOne;
};
