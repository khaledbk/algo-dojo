export const eggDrop = (eggs: number, floors: number): number => {
  const reachableFloors = new Array<number>(eggs + 1).fill(0);
  let moves = 0;

  while (reachableFloors[eggs] < floors) {
    moves += 1;

    for (let eggCount = eggs; eggCount >= 1; eggCount -= 1) {
      reachableFloors[eggCount] =
        reachableFloors[eggCount] + reachableFloors[eggCount - 1] + 1;
    }
  }

  return moves;
};
