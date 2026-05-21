#!/usr/bin/env tsx
/**
 * Scaffold a new algorithm: src/algorithms/<category>/<name>.ts + metadata/algorithms/<category>/<name>.json
 * Usage: npm run scaffold:algo <category> <name>
 * Example: npm run scaffold:algo strings reverse-words
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z][a-z0-9-]*$/;

function die(message: string): never {
  process.stderr.write(`scaffold:algo: ${message}\n`);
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
  die("usage: npm run scaffold:algo <category> <name>");
}
if (!KEBAB.test(categoryArg))
  die(`category must be kebab-case: got "${categoryArg}"`);
if (!KEBAB.test(nameArg)) die(`name must be kebab-case: got "${nameArg}"`);

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const sourceDir = join(repoRoot, "src", "algorithms", categoryArg);
const metaDir = join(repoRoot, "metadata", "algorithms", categoryArg);
const sourcePath = join(sourceDir, `${nameArg}.ts`);
const metaPath = join(metaDir, `${nameArg}.json`);

if (existsSync(sourcePath) || existsSync(metaPath)) {
  die(`algorithm already exists: ${nameArg} in category ${categoryArg}`);
}
mkdirSync(sourceDir, { recursive: true });
mkdirSync(metaDir, { recursive: true });

const fnName = toCamelCase(nameArg);
const label = toTitleCase(nameArg);

const sourceFile = `/**
 * ${label} — ${categoryArg}.
 * TODO: implement.
 */
export function ${fnName}(): unknown {
  throw new Error("not implemented");
}
`;

const metaFile =
  JSON.stringify(
    {
      $schema: "../../_schemas/algorithm.schema.json",
      key: nameArg,
      label,
      category: categoryArg,
      module: `src/algorithms/${categoryArg}/${nameArg}.ts`,
      entry: fnName,
      meta: {
        mode: "practice",
        order: 9999,
        summary: `TODO: one-sentence summary of ${label}.`,
        complexity: { time: "O(?)", space: "O(?)" },
        learningNotes: ["TODO: one bullet on the pattern this teaches."],
        args: {
          type: "object",
          required: ["input"],
          properties: {
            input: { type: "string" },
          },
        },
        runArgs: [
          {
            name: "input",
            type: "string",
            default: "TODO",
            hint: "describe the primary input",
          },
        ],
        samples: [{ input: "TODO", expected: "TODO" }],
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
  `next: implement ${sourcePath}, fill ${metaPath}, then run npm run discover -- --strict\n`,
);
