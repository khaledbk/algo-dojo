const { existsSync, mkdirSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { dirname, resolve } = require("node:path");
const { isSea, getAsset, getAssetKeys } = require("node:sea");
const { pathToFileURL } = require("node:url");

const EXTRACTABLE_PREFIXES = ["build/", "node_modules/"];

const readVersion = () => {
  try {
    const pkg = JSON.parse(getAsset("package.json", "utf8"));
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
};

const extractBuildTree = () => {
  const extractRoot = resolve(
    tmpdir(),
    "algorythims-playground-sea",
    `${readVersion()}-${process.platform}-${process.arch}`,
  );
  const entryPath = resolve(extractRoot, "build", "index.js");

  if (existsSync(entryPath)) {
    return entryPath;
  }

  for (const key of getAssetKeys()) {
    if (!EXTRACTABLE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      continue;
    }

    const targetPath = resolve(extractRoot, key);
    mkdirSync(dirname(targetPath), { recursive: true });

    const asset = getAsset(key);
    writeFileSync(targetPath, Buffer.from(new Uint8Array(asset)));
  }

  return entryPath;
};

(async () => {
  if (!isSea()) {
    throw new Error("SEA bootstrap must run inside a Node SEA executable.");
  }

  const entryPath = extractBuildTree();
  await import(pathToFileURL(entryPath).href);
})().catch((error) => {
  console.error("Failed to start SEA runtime:", error);
  process.exitCode = 1;
});
