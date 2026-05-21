/**
 * Two-pointer walk on a sorted array. O(n) time, O(1) space.
 *
 * Invariant: the answer (if any) lies between left and right inclusive.
 * - If numbers[left] + numbers[right] < target, the smallest reachable sum is
 *   too small → discard left by moving it right.
 * - If the sum > target, the largest reachable sum is too big → move right left.
 * - If equal, return 1-based indices.
 */
export const twoSumSorted = (
  numbers: number[],
  target: number,
): [number, number] => {
  let left = 0;
  let right = numbers.length - 1;

  while (left < right) {
    const sum = numbers[left] + numbers[right];

    if (sum === target) {
      return [left + 1, right + 1];
    }

    if (sum < target) {
      left += 1;
    } else {
      right -= 1;
    }
  }

  // Defensive: prompt guarantees a solution. Keep the contract typed.
  throw new Error("No two-sum pair found.");
};
