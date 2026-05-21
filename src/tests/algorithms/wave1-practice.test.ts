import assert from "node:assert/strict";
import test from "node:test";

import { wordBreak } from "@/algorithms/dynamic-programming/word-break";
import { longestCommonSubsequence } from "@/algorithms/dynamic-programming/longest-common-subsequence";
import { fourKeyKeyboard } from "@/algorithms/dynamic-programming/four-key-keyboard";
import { regularExpressionMatching } from "@/algorithms/dynamic-programming/regular-expression-matching";
import { houseRobber } from "@/algorithms/dynamic-programming/house-robber";
import { editDistance } from "@/algorithms/dynamic-programming/edit-distance";
import { eggDrop } from "@/algorithms/dynamic-programming/egg-drop";
import { magicTower } from "@/algorithms/dynamic-programming/magic-tower";
import { kmpStringMatching } from "@/algorithms/strings/kmp-string-matching";
import { stringMultiplication } from "@/algorithms/strings/string-multiplication";
import { trappingRainWater } from "@/algorithms/two-pointers/trapping-rain-water";

test("wordBreak segments reachable strings", () => {
  assert.equal(wordBreak("leetcode", ["leet", "code"]), true);
  assert.equal(
    wordBreak("catsandog", ["cats", "dog", "sand", "and", "cat"]),
    false,
  );
});

test("longestCommonSubsequence returns the shared subsequence length", () => {
  assert.equal(longestCommonSubsequence("abcde", "ace"), 3);
  assert.equal(longestCommonSubsequence("abc", "def"), 0);
});

test("fourKeyKeyboard finds the best copy-paste breakpoint", () => {
  assert.equal(fourKeyKeyboard(3), 3);
  assert.equal(fourKeyKeyboard(7), 9);
});

test("regularExpressionMatching supports dot and star", () => {
  assert.equal(regularExpressionMatching("aa", "a"), false);
  assert.equal(regularExpressionMatching("aa", "a*"), true);
  assert.equal(regularExpressionMatching("aab", "c*a*b"), true);
});

test("houseRobber keeps the best non-adjacent total", () => {
  assert.equal(houseRobber([1, 2, 3, 1]), 4);
  assert.equal(houseRobber([2, 7, 9, 3, 1]), 12);
});

test("editDistance counts insertions deletions and replacements", () => {
  assert.equal(editDistance("horse", "ros"), 3);
  assert.equal(editDistance("intention", "execution"), 5);
});

test("eggDrop returns the minimum number of moves", () => {
  assert.equal(eggDrop(2, 6), 3);
  assert.equal(eggDrop(3, 14), 4);
});

test("magicTower computes the dungeon minimum health", () => {
  assert.equal(
    magicTower([
      [-2, -3, 3],
      [-5, -10, 1],
      [10, 30, -5],
    ]),
    7,
  );
  assert.equal(magicTower([[0]]), 1);
});

test("kmpStringMatching finds the first match without rescanning the prefix", () => {
  assert.equal(kmpStringMatching("abxabcabcaby", "abcaby"), 6);
  assert.equal(kmpStringMatching("aaaaa", "bba"), -1);
});

test("stringMultiplication multiplies numeric strings", () => {
  assert.equal(stringMultiplication("123", "456"), "56088");
  assert.equal(stringMultiplication("0", "52"), "0");
});

test("trappingRainWater computes the trapped volume", () => {
  assert.equal(trappingRainWater([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]), 6);
  assert.equal(trappingRainWater([4, 2, 0, 3, 2, 5]), 9);
});
