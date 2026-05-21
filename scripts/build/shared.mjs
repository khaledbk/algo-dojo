import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));

export const repoRoot = resolve(scriptDir, "..", "..");
export const buildRoot = resolve(repoRoot, "build");
export const seaRoot = resolve(buildRoot, "sea");
export const buildEntryPath = resolve(buildRoot, "index.js");
export const seaBootstrapPath = resolve(
  repoRoot,
  "scripts",
  "build",
  "sea",
  "bootstrap.cjs",
);
export const seaConfigPath = resolve(seaRoot, "sea-config.json");
export const seaOutputPath = resolve(
  seaRoot,
  process.platform === "win32"
    ? "algorythims-playground.exe"
    : "algorythims-playground",
);

export const ensureDirectory = async (path) => {
  await mkdir(path, { recursive: true });
};

export const writeJsonFile = async (path, value) => {
  await ensureDirectory(dirname(path));
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};
