import { readProjectTextFile } from "@/app/runtime/project/assets";

const SOURCE_CACHE = new Map<string, string>();

/**
 * Read a file under the project root. The path is project-root-relative
 * (e.g. "src/sort/buble.ts"). Result is cached for the process lifetime.
 *
 * Returns a friendly placeholder if the file cannot be read so Read mode
 * never crashes — it's a best-effort lens, not a hard requirement.
 */
export const readProjectFile = async (
  relativePath: string,
): Promise<string> => {
  const cached = SOURCE_CACHE.get(relativePath);

  if (cached !== undefined) {
    return cached;
  }

  try {
    const content = await readProjectTextFile(relativePath);

    SOURCE_CACHE.set(relativePath, content);

    return content;
  } catch (error) {
    return `// Unable to read ${relativePath}: ${
      error instanceof Error ? error.message : String(error)
    }`;
  }
};

/**
 * Read multiple files and stitch them with named separators. Useful when a
 * topic spans more than one source file (e.g. a data-structure with helpers).
 */
export const readProjectFiles = async (
  paths: string[],
  options?: {
    renderFile?: (file: {
      path: string;
      content: string;
    }) => string | Promise<string>;
  },
): Promise<string> => {
  const contents = await Promise.all(
    paths.map(async (path) => {
      const content = await readProjectFile(path);

      if (options?.renderFile !== undefined) {
        return options.renderFile({ path, content });
      }

      return [`// ── ${path} ──`, content].join("\n");
    }),
  );

  return contents.join("\n\n");
};
