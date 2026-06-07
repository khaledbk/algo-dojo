import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const executablePath = resolve(
  process.cwd(),
  "build",
  "sea",
  process.platform === "win32"
    ? "algo-dojo.exe"
    : "algo-dojo",
);

const { stdout, stderr } = await execFileAsync(executablePath, [], {
  env: {
    ...process.env,
    ALGO_DOJO_SMOKE_MODE: "1",
  },
  maxBuffer: 1024 * 1024 * 16,
});

process.stdout.write(stdout);
process.stderr.write(stderr);
