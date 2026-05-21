import { existsSync } from "node:fs";
import { collectSeaAssetMap } from "./sea-assets.mjs";
import {
  buildEntryPath,
  seaBootstrapPath,
  seaConfigPath,
  seaOutputPath,
  writeJsonFile,
} from "./shared.mjs";

if (!existsSync(buildEntryPath)) {
  throw new Error(
    `Missing build entry at ${buildEntryPath}. Run npm run build:compile first.`,
  );
}

const assets = await collectSeaAssetMap();

await writeJsonFile(seaConfigPath, {
  main: seaBootstrapPath,
  mainFormat: "commonjs",
  executable: process.execPath,
  output: seaOutputPath,
  disableExperimentalSEAWarning: true,
  useCodeCache: false,
  execArgvExtension: "env",
  assets,
});

console.log(
  `Wrote SEA config to ${seaConfigPath} with ${Object.keys(assets).length} asset(s).`,
);
