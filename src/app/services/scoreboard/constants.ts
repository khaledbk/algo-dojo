import { homedir } from "node:os";
import { resolve } from "node:path";

export const SCOREBOARD_VERSION = 1 as const;
export const SCOREBOARD_PROFILE_ID = "local-default";
export const SCOREBOARD_ALGORITHM = "aes-256-gcm";
export const SCOREBOARD_KEY_BYTES = 32;
export const SCOREBOARD_DEFAULT_DIRECTORY = resolve(
  homedir(),
  ".algorythmics-playground",
);
export const SCOREBOARD_DEFAULT_PAYLOAD = "scoreboard.v1.enc.json";
export const SCOREBOARD_DEFAULT_KEY = "scoreboard.v1.key.json";
