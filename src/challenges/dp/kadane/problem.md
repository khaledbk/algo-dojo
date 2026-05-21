# Maximum Subarray (Kadane's Algorithm)

Given an integer array `nums`, find the contiguous subarray (containing at
least one number) which has the **largest sum** and return its sum.

A subarray is a contiguous part of an array.

## Constraints

- `1 <= nums.length <= 10^5`
- `-10^4 <= nums[i] <= 10^4`

## Signature

```ts
function maxSubArray(nums: number[]): number;
```

## DP framing

Let `dp[i]` = max sum of a subarray ending at index `i`. Then
`dp[i] = max(nums[i], dp[i-1] + nums[i])` and the answer is `max(dp)`.
Roll the recurrence into two variables → O(1) space.
