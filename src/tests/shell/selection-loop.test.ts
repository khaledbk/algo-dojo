import assert from "node:assert/strict";
import test from "node:test";
import { resolveSelectionLoopIndex } from "@/utils/selectionLoop";

test("selection loop wraps from the first item to the last on up", () => {
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "up",
      previousIndex: 0,
      observedIndex: 0,
      itemCount: 6,
    }),
    5,
  );
});

test("selection loop wraps from the last item to the first on down", () => {
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "down",
      previousIndex: 5,
      observedIndex: 5,
      itemCount: 6,
    }),
    0,
  );
});

test("selection loop also supports vi j/k keys", () => {
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "k",
      previousIndex: 0,
      observedIndex: 0,
      itemCount: 4,
    }),
    3,
  );
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "j",
      previousIndex: 3,
      observedIndex: 3,
      itemCount: 4,
    }),
    0,
  );
});

test("selection loop stays inactive away from the boundaries", () => {
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "down",
      previousIndex: 2,
      observedIndex: 3,
      itemCount: 6,
    }),
    undefined,
  );
});

test("selection loop ignores non-navigation keys and tiny lists", () => {
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "enter",
      previousIndex: 0,
      observedIndex: 0,
      itemCount: 6,
    }),
    undefined,
  );
  assert.equal(
    resolveSelectionLoopIndex({
      keyName: "up",
      previousIndex: 0,
      observedIndex: 0,
      itemCount: 1,
    }),
    undefined,
  );
});
