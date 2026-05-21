/**
 * Shared helpers for TopicSource implementations: AJV schema loading,
 * lazy module import-check at discover time, and a placeholder `toTopic`
 * for sections whose migration has not yet landed.
 *
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Ajv, { type ValidateFunction } from "ajv";
import addFormats from "ajv-formats";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const validatorCache = new Map<string, ValidateFunction>();

/** Compile and cache a JSON-Schema from `metadata/_schemas/<name>.schema.json`. */
function loadValidator(schemaName: string): ValidateFunction {
  const cached = validatorCache.get(schemaName);
  if (cached !== undefined) return cached;

  const schemaPath = resolve(
    process.cwd(),
    "metadata/_schemas",
    `${schemaName}.schema.json`,
  );
  const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
  const validate = ajv.compile(schema);
  validatorCache.set(schemaName, validate);
  return validate;
}

/** Validate `raw` against the schema; throws a developer-friendly aggregate on failure. */
export function validateAgainst<T>(
  schemaName: string,
  raw: unknown,
  source: string,
): T {
  const validate = loadValidator(schemaName);
  if (!validate(raw)) {
    const messages = (validate.errors ?? [])
      .map((err) => `${err.instancePath || "/"} ${err.message ?? ""}`)
      .join("; ");
    throw new Error(`${source} fails ${schemaName} schema: ${messages}`);
  }
  return raw as T;
}

/**
 * Discover-time import check: verifies that the source module exports the
 * symbols referenced by the metadata. Throws with a developer-facing message
 * naming the file and the missing export.
 */
export async function assertExports(
  modulePath: string,
  symbols: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const absolute = resolve(process.cwd(), modulePath);
  const mod = (await import(pathToFileURL(absolute).href)) as Record<
    string,
    unknown
  >;
  for (const symbol of symbols) {
    if (symbol === null || symbol === undefined) continue;
    if (symbol === "default") {
      if (!("default" in mod)) {
        throw new Error(`${modulePath} is missing a default export`);
      }
      continue;
    }
    if (!(symbol in mod)) {
      throw new Error(`${modulePath} does not export "${symbol}"`);
    }
  }
}
