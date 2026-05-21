import { rm } from "node:fs/promises";
import { buildRoot } from "./shared.mjs";

await rm(buildRoot, { recursive: true, force: true });
