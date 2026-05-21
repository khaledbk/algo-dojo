#!/usr/bin/env tsx
/**
 * Scaffold a new design pattern topic:
 *   src/patterns/<name>.ts
 *   metadata/patterns/<name>.json
 * Usage: npm run scaffold:pattern <name> [category]
 * Example: npm run scaffold:pattern chain-of-responsibility gof
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z][a-z0-9-]*$/;
const DEFAULT_CATEGORY = "gof";

function die(message: string): never {
  process.stderr.write(`scaffold:pattern: ${message}\n`);
  process.exit(1);
}

function toPascalCase(input: string): string {
  return input
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function toTitleCase(input: string): string {
  return input
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const [nameArg, categoryArg = DEFAULT_CATEGORY, ...rest] =
  process.argv.slice(2);
if (!nameArg || rest.length > 0) {
  die("usage: npm run scaffold:pattern <name> [category]");
}
if (!KEBAB.test(nameArg)) {
  die(`name must be kebab-case: got "${nameArg}"`);
}
if (!KEBAB.test(categoryArg)) {
  die(`category must be kebab-case: got "${categoryArg}"`);
}

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const sourceDir = join(repoRoot, "src", "patterns");
const metaDir = join(repoRoot, "metadata", "patterns");
const sourcePath = join(sourceDir, `${nameArg}.ts`);
const metaPath = join(metaDir, `${nameArg}.json`);

if (existsSync(sourcePath) || existsSync(metaPath)) {
  die(`pattern already exists: ${nameArg}`);
}

mkdirSync(sourceDir, { recursive: true });
mkdirSync(metaDir, { recursive: true });

const label = toTitleCase(nameArg);
const primaryType = `${toPascalCase(nameArg)}Pattern`;
const runEntry = `run${toPascalCase(nameArg)}Example`;

const sourceFile = `export class ${primaryType} {
  describe(): void {
    console.log("TODO: describe how this pattern coordinates the example objects.");
  }
}

export async function ${runEntry}(): Promise<void> {
  const pattern = new ${primaryType}();

  console.log("TODO: implement the worked example for ${label}.");
  pattern.describe();
}
`;

const metaFile =
  JSON.stringify(
    {
      $schema: "../_schemas/pattern.schema.json",
      key: nameArg,
      category: categoryArg,
      label,
      module: `src/patterns/${nameArg}.ts`,
      entry: primaryType,
      meta: {
        order: 9999,
        summary: [`TODO: describe the intent of ${label} in one sentence.`],
        example: [`TODO: add one bare example call for ${label}.`],
        keyTypes: [
          {
            name: primaryType,
            role: "TODO: explain the main role of this structural type.",
          },
        ],
        runEntry,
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
