export const containerWithMostWater = (heights: number[]): number => {
  let leftIndex = 0;
  let rightIndex = heights.length - 1;
  let bestArea = 0;
  while (leftIndex < rightIndex) {
    const width = rightIndex - leftIndex;
    const height = Math.min(heights[leftIndex], heights[rightIndex]);
    const area = width * height;
    if (area > bestArea) {
      bestArea = area;
    }
    if (heights[leftIndex] < heights[rightIndex]) {
      leftIndex += 1;
    } else {
      rightIndex -= 1;
    }
  }
  return bestArea;
};
