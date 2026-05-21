/**
 * Lower-bound binary search. O(log n).
 *
 * Invariant: the answer lies in [left, right]. When left > right, left is the
 * insertion index — no out-of-range gotchas because right starts at length-1
 * and can shrink to -1; left then equals nums.length only when target > all.
 */
export const searchInsert = (nums: number[], target: number): number => {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = (left + right) >>> 1;
    const value = nums[mid];

    if (value === target) {
      return mid;
    }

    if (value < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return left;
};
