# Longest Substring Without Repeating Characters

Given a string `s`, find the length of the **longest substring** without
repeating characters.

A substring is a contiguous sequence of characters within the string.

## Constraints

- `0 <= s.length <= 5 * 10^4`
- `s` consists of English letters, digits, symbols, and spaces.

## Signature

```ts
function lengthOfLongestSubstring(s: string): number;
```

## Hints

- Sliding window with two pointers.
- A `Map<char, lastSeenIndex>` lets you jump `left` forward in O(1) when a
  duplicate appears inside the window.
