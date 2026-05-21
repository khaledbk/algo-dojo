import crypto from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  SCOREBOARD_ALGORITHM,
  SCOREBOARD_DEFAULT_DIRECTORY,
  SCOREBOARD_DEFAULT_KEY,
  SCOREBOARD_DEFAULT_PAYLOAD,
  SCOREBOARD_KEY_BYTES,
  SCOREBOARD_PROFILE_ID,
  SCOREBOARD_VERSION,
} from "@/app/services/scoreboard/constants";
import {
  type ScoreboardMode,
  type ScoreboardModeLedger,
  type ScoreboardState,
  type ScoreboardStoragePaths,
} from "@/app/services/scoreboard/types";

type PersistedKeyEnvelope = {
  version: 1;
  secret: string;
};

type PersistedPayloadEnvelope = {
  version: 1;
  algorithm: typeof SCOREBOARD_ALGORITHM;
  salt: string;
  iv: string;
  tag: string;
  content: string;
};

const buildEmptyModeLedger = (): ScoreboardModeLedger => {
  return {
    allTimeHigh: 0,
    lastTimeHigh: 0,
    entries: {},
  };
};

const buildEmptyModes = (): Record<ScoreboardMode, ScoreboardModeLedger> => {
  return {
    quiz: buildEmptyModeLedger(),
    assessment: buildEmptyModeLedger(),
    challenge: buildEmptyModeLedger(),
    exam: buildEmptyModeLedger(),
  };
};

export const createEmptyScoreboardState = (): ScoreboardState => {
  return {
    version: SCOREBOARD_VERSION,
    profileId: SCOREBOARD_PROFILE_ID,
    updatedAt: new Date(0).toISOString(),
    modes: buildEmptyModes(),
  };
};

export const resolveDefaultScoreboardStoragePaths =
  (): ScoreboardStoragePaths => {
    const dataDirectory = SCOREBOARD_DEFAULT_DIRECTORY;

    return {
      dataDirectory,
      payloadFile: join(dataDirectory, SCOREBOARD_DEFAULT_PAYLOAD),
      keyFile: join(dataDirectory, SCOREBOARD_DEFAULT_KEY),
    };
  };

const ensureDirectory = (directory: string): void => {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
};

const ensureKeyEnvelope = (
  paths: ScoreboardStoragePaths,
): PersistedKeyEnvelope => {
  ensureDirectory(paths.dataDirectory);

  if (existsSync(paths.keyFile)) {
    return JSON.parse(
      readFileSync(paths.keyFile, "utf8"),
    ) as PersistedKeyEnvelope;
  }

  const envelope: PersistedKeyEnvelope = {
    version: SCOREBOARD_VERSION,
    secret: crypto.randomBytes(32).toString("hex"),
  };
  writeFileSync(paths.keyFile, `${JSON.stringify(envelope, null, 2)}\n`, {
    mode: 0o600,
  });
  return envelope;
};

const encryptState = (
  state: ScoreboardState,
  keyEnvelope: PersistedKeyEnvelope,
): PersistedPayloadEnvelope => {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(keyEnvelope.secret, salt, SCOREBOARD_KEY_BYTES);
  const cipher = crypto.createCipheriv(SCOREBOARD_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(state), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    version: SCOREBOARD_VERSION,
    algorithm: SCOREBOARD_ALGORITHM,
    salt: salt.toString("hex"),
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
    content: encrypted.toString("hex"),
  };
};

const isScoreboardState = (value: unknown): value is ScoreboardState => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ScoreboardState>;
  return (
    candidate.version === SCOREBOARD_VERSION &&
    typeof candidate.profileId === "string" &&
    typeof candidate.updatedAt === "string" &&
    typeof candidate.modes === "object" &&
    candidate.modes !== null
  );
};

const decryptState = (
  payload: PersistedPayloadEnvelope,
  keyEnvelope: PersistedKeyEnvelope,
): ScoreboardState => {
  const salt = Buffer.from(payload.salt, "hex");
  const iv = Buffer.from(payload.iv, "hex");
  const tag = Buffer.from(payload.tag, "hex");
  const key = crypto.scryptSync(keyEnvelope.secret, salt, SCOREBOARD_KEY_BYTES);
  const decipher = crypto.createDecipheriv(SCOREBOARD_ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.content, "hex")),
    decipher.final(),
  ]);
  const parsed = JSON.parse(decrypted.toString("utf8")) as unknown;

  if (!isScoreboardState(parsed)) {
    throw new Error("Invalid scoreboard payload.");
  }

  return parsed;
};

const normalizeState = (state: ScoreboardState): ScoreboardState => {
  return {
    version: SCOREBOARD_VERSION,
    profileId:
      state.profileId.trim().length > 0
        ? state.profileId
        : SCOREBOARD_PROFILE_ID,
    updatedAt:
      state.updatedAt.trim().length > 0
        ? state.updatedAt
        : new Date(0).toISOString(),
    modes: {
      quiz: state.modes.quiz ?? buildEmptyModeLedger(),
      assessment: state.modes.assessment ?? buildEmptyModeLedger(),
      challenge: state.modes.challenge ?? buildEmptyModeLedger(),
      exam: state.modes.exam ?? buildEmptyModeLedger(),
    },
  };
};

export const loadScoreboardState = (
  paths: ScoreboardStoragePaths = resolveDefaultScoreboardStoragePaths(),
): ScoreboardState => {
  try {
    if (!existsSync(paths.payloadFile)) {
      return createEmptyScoreboardState();
    }

    const keyEnvelope = ensureKeyEnvelope(paths);
    const payload = JSON.parse(
      readFileSync(paths.payloadFile, "utf8"),
    ) as PersistedPayloadEnvelope;

    return normalizeState(decryptState(payload, keyEnvelope));
  } catch {
    return createEmptyScoreboardState();
  }
};

export const saveScoreboardState = (
  state: ScoreboardState,
  paths: ScoreboardStoragePaths = resolveDefaultScoreboardStoragePaths(),
): void => {
  ensureDirectory(dirname(paths.payloadFile));
  const normalizedState = normalizeState(state);
  const keyEnvelope = ensureKeyEnvelope(paths);
  const payload = encryptState(normalizedState, keyEnvelope);

  writeFileSync(paths.payloadFile, `${JSON.stringify(payload, null, 2)}\n`, {
    mode: 0o600,
  });
};
