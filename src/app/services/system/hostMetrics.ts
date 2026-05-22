import { execFile as execFileCallback } from "node:child_process";
import { statfsSync } from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import type {
  CpuTimesSample,
  ExecFileLike,
  MonitorDependencies,
} from "@/app/services/system/monitorTypes";

const execFile = promisify(execFileCallback);
const GPU_PROBE_TIMEOUT_MS = 1200;

export const clampPercent = (value: number): number => {
  return Math.max(0, Math.min(100, Math.round(value)));
};

export const formatBytes = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let index = 0;
  let nextValue = value;

  while (nextValue >= 1024 && index < units.length - 1) {
    nextValue /= 1024;
    index += 1;
  }

  const digits = nextValue >= 10 || index === 0 ? 0 : 1;
  return `${nextValue.toFixed(digits)} ${units[index]}`;
};

export const captureCpuTimes = (): CpuTimesSample[] => {
  return os.cpus().map((cpu) => {
    const total =
      cpu.times.user +
      cpu.times.nice +
      cpu.times.sys +
      cpu.times.idle +
      cpu.times.irq;

    return {
      idle: cpu.times.idle,
      total,
    };
  });
};

export const calculateCpuUsage = (
  previous: CpuTimesSample[],
  current: CpuTimesSample[],
): number | null => {
  if (previous.length === 0 || previous.length !== current.length) {
    return null;
  }

  let idleDelta = 0;
  let totalDelta = 0;

  for (let index = 0; index < current.length; index += 1) {
    const previousSample = previous[index];
    const currentSample = current[index];
    const cpuTotalDelta = Math.max(
      0,
      currentSample.total - previousSample.total,
    );
    const cpuIdleDelta = Math.max(0, currentSample.idle - previousSample.idle);
    totalDelta += cpuTotalDelta;
    idleDelta += Math.min(cpuIdleDelta, cpuTotalDelta);
  }

  if (totalDelta <= 0) {
    return null;
  }

  return clampPercent(((totalDelta - idleDelta) / totalDelta) * 100);
};

export const readRamUsage = () => {
  const totalBytes = os.totalmem();
  const usedBytes = totalBytes - os.freemem();

  return {
    totalBytes,
    usedBytes,
    percent: clampPercent((usedBytes / totalBytes) * 100),
  };
};

export const readDiskUsage = () => {
  try {
    const diskStats = statfsSync("/", { bigint: true });
    const totalBytes = Number(diskStats.blocks * diskStats.bsize);
    const availableBytes = Number(diskStats.bavail * diskStats.bsize);

    return {
      percent:
        totalBytes > 0
          ? clampPercent(((totalBytes - availableBytes) / totalBytes) * 100)
          : null,
      availableBytes,
    };
  } catch {
    return {
      percent: null,
      availableBytes: null,
    };
  }
};

const parseGpuUsageFromIoreg = (stdout: string): number | null => {
  const patterns = [
    /"Device Utilization %" = (\d+)/i,
    /"GPU Busy" = (\d+)/i,
    /"GPU Utilization" = (\d+)/i,
    /"gpu-core-utilization" = (\d+)/i,
  ];

  for (const pattern of patterns) {
    const match = stdout.match(pattern);
    if (match !== null) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value)) {
        return clampPercent(value);
      }
    }
  }

  return null;
};

export const readGpuUsage = async (
  dependencies: Pick<MonitorDependencies, "execFileImpl" | "platform">,
): Promise<number | null> => {
  const platform = dependencies.platform ?? process.platform;
  if (platform !== "darwin") {
    return null;
  }

  try {
    const runner: ExecFileLike = dependencies.execFileImpl ?? execFile;
    const { stdout } = await runner(
      "ioreg",
      ["-r", "-d", "1", "-w", "0", "-c", "IOAccelerator"],
      { timeout: GPU_PROBE_TIMEOUT_MS },
    );
    return parseGpuUsageFromIoreg(stdout);
  } catch {
    return null;
  }
};
