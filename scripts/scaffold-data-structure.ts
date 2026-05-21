#!/usr/bin/env tsx
/**
 * Scaffold a new data structure topic:
 *   src/data-structures/<category>/<name>.ts
 *   metadata/data-structures/<category>/<name>.json
 * Usage: npm run scaffold:data-structure <category> <name>
 * Example: npm run scaffold:data-structure trees tree-preorder
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z][a-z0-9-]*$/;

function die(message: string): never {
  process.stderr.write(`scaffold:data-structure: ${message}\n`);
  process.exit(1);
}

function toCamelCase(input: string): string {
  return input
    .split("-")
    .map((part, index) =>
      index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join("");
}

function toTitleCase(input: string): string {
  return input
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const [categoryArg, nameArg, ...rest] = process.argv.slice(2);
if (!categoryArg || !nameArg || rest.length > 0) {
  die("usage: npm run scaffold:data-structure <category> <name>");
}
if (!KEBAB.test(categoryArg)) {
  die(`category must be kebab-case: got "${categoryArg}"`);
}
if (!KEBAB.test(nameArg)) {
  die(`name must be kebab-case: got "${nameArg}"`);
}

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const sourceDir = join(repoRoot, "src", "data-structures", categoryArg);
const metaDir = join(repoRoot, "metadata", "data-structures", categoryArg);
const sourcePath = join(sourceDir, `${nameArg}.ts`);
const metaPath = join(metaDir, `${nameArg}.json`);

if (existsSync(sourcePath) || existsSync(metaPath)) {
  die(
    `data structure topic already exists: ${nameArg} in category ${categoryArg}`,
  );
}

mkdirSync(sourceDir, { recursive: true });
mkdirSync(metaDir, { recursive: true });

const label = toTitleCase(nameArg);
const benchmarkName = `benchmark${toCamelCase(nameArg).charAt(0).toUpperCase()}${toCamelCase(nameArg).slice(1)}`;
const prepareName = `prepare${toCamelCase(nameArg).charAt(0).toUpperCase()}${toCamelCase(nameArg).slice(1)}`;

const sourceFile = `import type { DataStructureExample } from "@/app/types/algorithms";

export default function ${benchmarkName}(size: number): void {
  void size;
  throw new Error("not implemented");
}

export function ${prepareName}(size: number): DataStructureExample {
  return {
    inputSummary: \`TODO describe the input for size ${"${size}"}\`,
    outputSummary: "TODO describe the observed output",
  };
}
`;

const metaFile =
  JSON.stringify(
    {
      $schema: "../../_schemas/data-structure.schema.json",
      key: nameArg,
      category: categoryArg,
      label,
      module: `src/data-structures/${categoryArg}/${nameArg}.ts`,
      entry: "default",
      prepare: prepareName,
      meta: {
        order: 9999,
        description: `TODO: describe what ${label} demonstrates.`,
        learningNotes: [
          "TODO: describe the core structure operation or traversal pattern.",
        ],
        technique: "Data Structure Operations",
        complexity: {
          time: "O(n)",
          space: "O(n)",
          bestCase: "O(n)",
          averageCase: "O(n)",
          worstCase: "O(n)",
          auxiliarySpace: "O(n)",
          graphOrder: "O(n)",
        },
        defaults: {
          minInputSize: 10,
          defaultMaxInputSize: 100,
          maxInputSize: 1000,
          benchmarkRepetitions: {
            floor: 10,
            scale: 10000,
          },
        },
        inputSizeLabel: "number of elements",
      },
    },
    null,
    2,
  ) + "\n";

writeFileSync(sourcePath, sourceFile);
writeFileSync(metaPath, metaFile);

process.stdout.write(`scaffolded ${sourcePath}\n`);
process.stdout.write(`scaffolded ${metaPath}\n`);
process.stdout.write(
  "next: implement the module, fill the metadata, then run npm run discover -- --strict\n",
);
