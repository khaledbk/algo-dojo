import { execFile } from "node:child_process";
import fg from "fast-glob";
import { relative, resolve } from "node:path";
import { promisify } from "node:util";
import { repoRoot } from "./shared.mjs";

const execFileAsync = promisify(execFile);

export const listRuntimeDependencyDirectories = async () => {
  const { stdout } = await execFileAsync(
    "npm",
    ["ls", "--omit=dev", "--all", "--parseable"],
    {
      cwd: repoRoot,
      maxBuffer: 1024 * 1024 * 16,
    },
  );

  return stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== repoRoot)
    .sort();
};

export const collectRuntimeDependencyAssets = async () => {
  const directories = await listRuntimeDependencyDirectories();
  const entries = [];

  for (const directory of directories) {
    const files = await fg("**/*", {
      cwd: directory,
      onlyFiles: true,
      dot: true,
      followSymbolicLinks: false,
    });

    for (const relativePath of files) {
      const absolutePath = resolve(directory, relativePath);
      const repoRelativePath = relative(repoRoot, absolutePath);
      entries.push([repoRelativePath, absolutePath]);
    }
  }

  return Object.fromEntries(
    entries.sort(([left], [right]) => left.localeCompare(right)),
  );
};
