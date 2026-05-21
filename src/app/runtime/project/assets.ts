import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import * as sea from "node:sea";
import { resolveProjectPath } from "@/app/runtime/project/root";

const seaAssetKeys = new Set<string>(
  sea.isSea() ? sea.getAssetKeys() : ([] as string[]),
);

const readSeaTextAsset = (relativePath: string): string | undefined => {
  if (!sea.isSea() || !seaAssetKeys.has(relativePath)) {
    return undefined;
  }

  return sea.getAsset(relativePath, "utf8");
};

export const hasProjectAsset = (relativePath: string): boolean => {
  if (sea.isSea()) {
    return seaAssetKeys.has(relativePath);
  }

  return existsSync(resolveProjectPath(relativePath));
};

export const readProjectTextFile = async (
  relativePath: string,
): Promise<string> => {
  const embedded = readSeaTextAsset(relativePath);
  if (embedded !== undefined) {
    return embedded;
  }

  return readFile(resolveProjectPath(relativePath), "utf8");
};

export const readProjectTextFileSync = (relativePath: string): string => {
  const embedded = readSeaTextAsset(relativePath);
  if (embedded !== undefined) {
    return embedded;
  }

  return readFileSync(resolveProjectPath(relativePath), "utf8");
};

export const readProjectJsonFileSync = <T>(relativePath: string): T => {
  return JSON.parse(readProjectTextFileSync(relativePath)) as T;
};
