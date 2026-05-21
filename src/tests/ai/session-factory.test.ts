import assert from "node:assert/strict";
import test from "node:test";
import { createAiSessionFactory } from "@/ai/session/factory";

test("ai session factory resolves handlers per mode without touching transports", async () => {
  const factory = createAiSessionFactory({
    benchmark: () => ({ run: async () => "benchmark" }),
    read: () => ({ run: async () => "read" }),
  });

  const benchmarkHandler = factory.create("benchmark", {
    enabled: true,
    model: "demo",
    generate: async () => "",
    stream: async () => "",
  });

  const readHandler = factory.create("read", {
    enabled: true,
    model: "demo",
    generate: async () => "",
    stream: async () => "",
  });

  assert.equal(await benchmarkHandler.run({} as never, () => {}), "benchmark");
  assert.equal(await readHandler.run({} as never, () => {}), "read");
});
