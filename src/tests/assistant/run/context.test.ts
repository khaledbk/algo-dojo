import assert from "node:assert/strict";
import test from "node:test";
import { buildRunAssistantContextPacket } from "@/ai/assistant/run/context";

test("run assistant context packet groups ansi headings and appends side context", () => {
  const packet = buildRunAssistantContextPacket({
    lessonLines: [
      "\u001b[36m── Source ──\u001b[0m",
      "export const demo = 1;",
      "",
      "\u001b[36m── Learning notes ──\u001b[0m",
      "  • Read the factory contract.",
    ],
    detailLines: ["Gang-of-Four design patterns with runnable examples."],
    runSnapshotLines: ["Rendering light button"],
    sessionKey: "run-session-1",
    title: "Read · Abstract Factory",
  });

  assert.equal(packet.title, "Read · Abstract Factory");
  assert.deepEqual(
    packet.sections.map((section) => section.id),
    ["source", "learning-notes", "details", "run-example"],
  );
  assert.equal(packet.sections[0]?.text, "export const demo = 1;");
  assert.equal(
    packet.sections[2]?.text,
    "Gang-of-Four design patterns with runnable examples.",
  );
});
