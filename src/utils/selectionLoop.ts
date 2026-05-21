type SelectionLoopDirection = "up" | "down";

const LOOP_KEY_TO_DIRECTION: Partial<Record<string, SelectionLoopDirection>> = {
  down: "down",
  j: "down",
  k: "up",
  up: "up",
};

export const resolveSelectionLoopIndex = (options: {
  keyName?: string;
  previousIndex: number;
  observedIndex: number;
  itemCount: number;
}): number | undefined => {
  if (options.itemCount <= 1) {
    return undefined;
  }

  const direction =
    options.keyName === undefined
      ? undefined
      : LOOP_KEY_TO_DIRECTION[options.keyName];

  if (direction === undefined) {
    return undefined;
  }

  if (
    direction === "up" &&
    options.previousIndex === 0 &&
    options.observedIndex === 0
  ) {
    return options.itemCount - 1;
  }

  if (
    direction === "down" &&
    options.previousIndex === options.itemCount - 1 &&
    options.observedIndex === options.itemCount - 1
  ) {
    return 0;
  }

  return undefined;
};
