import { readCatalog, type Catalog } from "@/app/catalog/catalogReader";
import { readProjectFile } from "@/app/services/source/sourceLoader";
import type { ChallengeSpec, ChallengeTestCase } from "@/ai/grader/challenge";

export type ChallengeManifest = {
  key: string;
  category: string;
  title: string;
  language: string;
  rubric: string[];
  tests: ChallengeTestCase[];
  /** Project-relative paths. */
  problemPath: string;
  referencePath: string;
};

export const validateChallengeManifest = (
  raw: unknown,
  source: string,
): ChallengeManifest => {
  if (typeof raw !== "object" || raw === null) {
    throw new Error(`Invalid challenge manifest at ${source}.`);
  }
  const value = raw as Record<string, unknown>;
  const required: Array<keyof ChallengeManifest> = [
    "key",
    "category",
    "title",
    "language",
    "rubric",
    "tests",
    "problemPath",
    "referencePath",
  ];
  for (const field of required) {
    if (value[field] === undefined) {
      throw new Error(`Challenge manifest ${source} missing field: ${field}.`);
    }
  }
  return value as unknown as ChallengeManifest;
};

export const loadChallengeFromManifest = async (
  manifest: ChallengeManifest,
): Promise<ChallengeSpec> => {
  const problem = await readProjectFile(manifest.problemPath);
  const reference = await readProjectFile(manifest.referencePath);

  return {
    key: manifest.key,
    title: manifest.title,
    category: manifest.category,
    problem,
    rubric: manifest.rubric,
    reference,
    tests: manifest.tests,
    language: manifest.language,
  };
};

const readChallengeManifestEntries = (
  catalog: Catalog,
): Array<{
  source: string;
  value: unknown;
}> => {
  const section = catalog.sections.find(
    (entry) => entry.section === "challenges",
  );
  if (section === undefined) {
    return [];
  }

  return section.categories.flatMap((category) => {
    return category.items.map((item) => {
      return {
        source: item.source,
        value: item.meta,
      };
    });
  });
};

export type ChallengeManifestLoadEvent = {
  category: string;
  source: string;
  key: string;
  label: string;
};

export const loadAllChallengeManifests = (
  options: {
    catalog?: Catalog;
    onManifestLoaded?: (event: ChallengeManifestLoadEvent) => void;
  } = {},
): ChallengeManifest[] => {
  const catalog = options.catalog ?? readCatalog();

  return readChallengeManifestEntries(catalog).map((entry) => {
    const manifest = validateChallengeManifest(entry.value, entry.source);
    options.onManifestLoaded?.({
      category: manifest.category,
      source: entry.source,
      key: manifest.key,
      label: manifest.title,
    });
    return manifest;
  });
};
