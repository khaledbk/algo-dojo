export const trappingRainWater = (heights: number[]): number => {
  let left = 0;
  let right = heights.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let trappedWater = 0;

  while (left < right) {
    leftMax = Math.max(leftMax, heights[left]);
    rightMax = Math.max(rightMax, heights[right]);

    if (leftMax <= rightMax) {
      trappedWater += leftMax - heights[left];
      left += 1;
      continue;
    }

    trappedWater += rightMax - heights[right];
    right -= 1;
  }

  return trappedWater;
};
