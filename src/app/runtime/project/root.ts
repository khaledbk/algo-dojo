import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const runtimeModuleDir = dirname(fileURLToPath(import.meta.url));

/**
 * Source path: src/app/runtime/project/root.ts
 * Build path:  build/app/runtime/project/root.js
 *
 * In both layouts, four parent hops reach the package root.
 */
export const projectRoot = resolve(runtimeModuleDir, "..", "..", "..", "..");

export const resolveProjectPath = (relativePath: string): string => {
  return resolve(projectRoot, relativePath);
};

export const projectPathToFileUrl = (relativePath: string): string => {
  return pathToFileURL(resolveProjectPath(relativePath)).href;
};
