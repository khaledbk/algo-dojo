export type FetchLike = typeof fetch;

export type ExecFileLike = (
  file: string,
  args: string[],
  options?: { timeout?: number },
) => Promise<{ stdout: string; stderr: string }>;

export type MonitorDependencies = {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: FetchLike;
  now?: () => number;
  execFileImpl?: ExecFileLike;
  platform?: NodeJS.Platform;
};

export type CpuTimesSample = {
  idle: number;
  total: number;
};

export type DashboardUsageMetric = {
  label: string;
  percent: number | null;
  detail: string;
};

export type DashboardAiStatus = {
  enabled: boolean;
  provider: "ollama" | "openai-compatible";
  model: string;
  baseURL: string;
  reachable: boolean;
  loaded: boolean | null;
  modelAvailable: boolean | null;
  loadedCount: number;
  latencyMs: number | null;
  gpuMemoryBytes: number | null;
  detail: string;
};

export type DashboardSystemSnapshot = {
  updatedAt: number;
  cpu: DashboardUsageMetric;
  ram: DashboardUsageMetric;
  gpu: DashboardUsageMetric;
  disk: DashboardUsageMetric;
  ai: DashboardAiStatus;
};

export type SystemMonitor = {
  getSnapshot(): DashboardSystemSnapshot;
  refresh(): Promise<DashboardSystemSnapshot>;
  dispose(): void;
};

export type OllamaProcessStatus = {
  loaded: boolean;
  loadedCount: number;
  gpuMemoryBytes: number | null;
};

export type TimedJsonResponse = {
  ok: boolean;
  status: number;
  latencyMs: number;
  payload: unknown;
};

export type AiServiceProbeDependencies = Pick<
  MonitorDependencies,
  "fetchImpl" | "now"
> & {
  includeGatewayIssue?: boolean;
};
