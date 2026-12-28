import assert from "node:assert/strict";
import test from "node:test";
import { formatMissedAnswerMessage } from "@/app/constants/quiz";

test("missed answer feedback ends with exactly one punctuation mark", () => {
  const prefix = "Not quite. The correct answer was: ";

  assert.equal(formatMissedAnswerMessage("True"), `${prefix}True.`);
  assert.equal(
    formatMissedAnswerMessage("Check it first."),
    `${prefix}Check it first.`,
  );
  assert.equal(
    formatMissedAnswerMessage("Who owns it?"),
    `${prefix}Who owns it?`,
  );
});
