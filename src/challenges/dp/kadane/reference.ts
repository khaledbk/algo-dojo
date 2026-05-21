/**
 * Kadane's algorithm. O(n) time, O(1) space.
 *
 * Recurrence: best subarray ending at i is either nums[i] alone, or the best
 * one ending at i-1 extended by nums[i].
 */
export const maxSubArray = (nums: number[]): number => {
  if (nums.length === 0) {
    throw new Error("maxSubArray requires a non-empty array.");
  }

  let current = nums[0];
  let best = nums[0];

  for (let index = 1; index < nums.length; index += 1) {
    current = Math.max(nums[index], current + nums[index]);
    best = Math.max(best, current);
  }

  return best;
};
