export const magicTower = (grid: number[][]): number => {
  const rows = grid.length;
  const columns = grid[0]?.length ?? 0;
  const minimumHealth = Array.from({ length: rows + 1 }, () => {
    return new Array<number>(columns + 1).fill(Number.POSITIVE_INFINITY);
  });

  minimumHealth[rows][columns - 1] = 1;
  minimumHealth[rows - 1][columns] = 1;

  for (let row = rows - 1; row >= 0; row -= 1) {
    for (let column = columns - 1; column >= 0; column -= 1) {
      const nextHealth = Math.min(
        minimumHealth[row + 1][column],
        minimumHealth[row][column + 1],
      );

      minimumHealth[row][column] = Math.max(1, nextHealth - grid[row][column]);
    }
  }

  return minimumHealth[0][0];
};
