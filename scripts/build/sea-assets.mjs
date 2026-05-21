import fg from "fast-glob";
import { resolve } from "node:path";
import { collectRuntimeDependencyAssets } from "./runtime-dependencies.mjs";
import { repoRoot } from "./shared.mjs";

const buildAssetGlobs = ["build/**/*.js", "build/**/*.json"];
const runtimeAssetGlobs = [
  "package.json",
  "src/**/*.{json,md,ts,tsx,txt}",
];
const ignoredAssetGlobs = ["build/sea/**", "src/tests/**"];

export const collectSeaAssetMap = async () => {
  const files = await fg([...buildAssetGlobs, ...runtimeAssetGlobs], {
    cwd: repoRoot,
    onlyFiles: true,
    ignore: ignoredAssetGlobs,
  });
  const dependencyAssets = await collectRuntimeDependencyAssets();
  const fileAssets = Object.fromEntries(
    files.sort().map((relativePath) => {
      return [relativePath, resolve(repoRoot, relativePath)];
    }),
  );

  return {
    ...fileAssets,
    ...dependencyAssets,
  };
};
