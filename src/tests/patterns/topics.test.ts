import assert from "node:assert/strict";
import test from "node:test";
import { readCatalog } from "@/app/catalog/catalogReader";
import { buildAllTopics } from "@/app/catalog/topics";
import { LEARNING_MODE, TOPIC_GROUP } from "@/app/types/topic";

const findCatalogItem = (sectionName: string, key: string) => {
  const catalog = readCatalog();
  const section = catalog.sections.find(
    (entry) => entry.section === sectionName,
  );
  if (section === undefined) {
    return undefined;
  }

  for (const category of section.categories) {
    const item = category.items.find((candidate) => candidate.key === key);
    if (item !== undefined) {
      return item;
    }
  }

  return undefined;
};

test("pattern catalog exposes summary metadata", () => {
  const factory = findCatalogItem("patterns", "factory")?.meta as
    | {
        meta: {
          summary: string[];
          example: string[];
        };
      }
    | undefined;

  assert.deepEqual(factory?.meta.summary, [
    "Create concrete objects through one factory method so callers depend on an abstraction instead of constructors.",
  ]);
  assert.deepEqual(factory?.meta.example, [
    'VehicleFactory.createVehicle("car").create()',
  ]);
});

test("pattern topics auto-launch the merged read-plus-run screen", () => {
  const topics = buildAllTopics().filter(
    (topic) => topic.group === TOPIC_GROUP.patterns,
  );

  const factory = topics.find((topic) => topic.key === "factory");
  const singleton = topics.find((topic) => topic.key === "singleton");

  assert.deepEqual(
    factory?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.run],
  );
  assert.deepEqual(
    singleton?.modes.map((mode) => mode.mode),
    [LEARNING_MODE.run],
  );
});
