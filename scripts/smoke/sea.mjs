import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const executablePath = resolve(
  process.cwd(),
  "build",
  "sea",
  process.platform === "win32"
    ? "algorythims-playground.exe"
    : "algorythims-playground",
);

const { stdout, stderr } = await execFileAsync(executablePath, [], {
  env: {
    ...process.env,
    ALGORYTHMICS_SMOKE_MODE: "1",
  },
  maxBuffer: 1024 * 1024 * 16,
});

process.stdout.write(stdout);
process.stderr.write(stderr);
