# Two Sum II — Input Array Is Sorted

Given a **1-indexed** array of integers `numbers` that is already sorted in
non-decreasing order, find two numbers such that they add up to a specific
`target` number.

Return the indices of the two numbers (1-indexed) as an array `[index1, index2]`
of length 2 with `1 <= index1 < index2 <= numbers.length`.

The tests are generated such that there is **exactly one solution**. You may
not use the same element twice.

Your solution must use **only constant extra space**.

## Signature

```ts
function twoSumSorted(numbers: number[], target: number): [number, number];
```
