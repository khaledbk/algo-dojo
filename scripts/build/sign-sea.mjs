import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { seaOutputPath } from "./shared.mjs";

const execFileAsync = promisify(execFile);

if (process.platform !== "darwin") {
  process.exit(0);
}

await execFileAsync("codesign", ["--sign", "-", seaOutputPath]);
console.log(`Signed SEA executable at ${seaOutputPath}.`);
