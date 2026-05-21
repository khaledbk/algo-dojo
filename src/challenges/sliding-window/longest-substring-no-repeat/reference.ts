/**
 * Sliding window with last-seen-index map. O(n) time, O(min(n, alphabet)) space.
 *
 * Invariant: the window [left, right] contains only distinct characters.
 * When the right character was seen at index `prev` and `prev >= left`, the
 * window violates the invariant — fast-forward `left` to `prev + 1` to restore.
 */
export const lengthOfLongestSubstring = (s: string): number => {
  const lastSeen = new Map<string, number>();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right += 1) {
    const char = s[right];
    const previous = lastSeen.get(char);

    if (previous !== undefined && previous >= left) {
      left = previous + 1;
    }

    lastSeen.set(char, right);
    best = Math.max(best, right - left + 1);
  }

  return best;
};
