import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPatternMenuDetails,
  buildPatternNextStepHeader,
  buildPatternRunLog,
} from "@/app/services/patterns/presentation";

test("pattern menu details expose intent, example, and key classes", () => {
  const details = buildPatternMenuDetails("factory");

  assert.ok(details !== undefined);
  assert.deepEqual(details.slice(0, 5), [
    "Intent",
    "- Create concrete objects through one factory method so callers depend on an abstraction instead of constructors.",
    "",
    "Bare example",
    '- VehicleFactory.createVehicle("car").create()',
  ]);
  assert.ok(
    details.includes(
      "- VehicleFactory: Chooses the concrete Vehicle implementation from one creation method.",
    ),
  );
});

test("pattern next-step header keeps only the metadata sections", () => {
  const header = buildPatternNextStepHeader("adapter");

  assert.ok(header !== undefined);
  assert.ok(!header.includes("Last run snapshot"));
  assert.ok(header.includes("Intent"));
  assert.ok(header.includes("Bare example"));
  assert.ok(header.includes("Key classes"));
});

test("pattern run log returns a trimmed snapshot for the auxiliary panel", () => {
  const runLog = buildPatternRunLog([
    "Calling a legacy cents-based API through a dollars-based adapter",
    "Processing legacy payment of 4999 cents",
  ]);

  assert.equal(runLog.length, 2);
  assert.ok(
    runLog.includes(
      "Calling a legacy cents-based API through a dollars-based adapter",
    ),
  );
  assert.ok(runLog.includes("Processing legacy payment of 4999 cents"));
});
