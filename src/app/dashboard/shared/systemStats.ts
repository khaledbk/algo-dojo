import {
  escapeMarkupBraces,
  truncate,
  wrapDashboardSubdued,
} from "@/app/dashboard/shared/markup";
import type {
  DashboardAiStatus,
  DashboardSystemSnapshot,
  DashboardUsageMetric,
} from "@/app/services/system/monitor";

const DASHBOARD_SYSTEM_BAR_WIDTH = 6;
const DASHBOARD_SYSTEM_SEGMENT_MIN_WIDTH = 22;
const DASHBOARD_SYSTEM_SEGMENT_SEPARATOR = ` ${wrapDashboardSubdued("│")} `;
const DASHBOARD_MARKUP_TAG_PATTERN = /\{[^}]+\}/g;

const decodeVisibleText = (value: string): string => {
  return value
    .replace(/\{open\}/g, "{")
    .replace(/\{close\}/g, "}")
    .replace(DASHBOARD_MARKUP_TAG_PATTERN, "");
};

const measureVisibleLength = (value: string): number => {
  return decodeVisibleText(value).length;
};

const padVisibleText = (value: string, width: number): string => {
  const visibleLength = measureVisibleLength(value);
  if (visibleLength >= width) {
    return value;
  }

  return `${value}${" ".repeat(width - visibleLength)}`;
};

const renderSystemSegments = (segments: string[], width?: number): string => {
  if (width === undefined) {
    return segments.join("  ");
  }

  const separatorWidth = 3;
  const totalSeparatorWidth = separatorWidth * Math.max(segments.length - 1, 0);

  if (
    width <
    segments.length * DASHBOARD_SYSTEM_SEGMENT_MIN_WIDTH + totalSeparatorWidth
  ) {
    return segments.join("  ");
  }

  const availableWidth = width - totalSeparatorWidth;
  const baseWidth = Math.floor(availableWidth / segments.length);
  const remainder = availableWidth % segments.length;

  return segments
    .map((segment, index) => {
      return padVisibleText(segment, baseWidth + (index < remainder ? 1 : 0));
    })
    .join(DASHBOARD_SYSTEM_SEGMENT_SEPARATOR);
};

const renderSystemStatsLayout = (options: {
  metricSegments: string[];
  trailingSegment: string;
  width?: number;
}): string => {
  if (options.width === undefined) {
    return [...options.metricSegments, options.trailingSegment].join("  ");
  }

  const trailingWidth = measureVisibleLength(options.trailingSegment);
  const minimumGap = 2;
  const metricWidth = options.width - trailingWidth - minimumGap;

  if (metricWidth <= 0) {
    return [...options.metricSegments, options.trailingSegment].join("  ");
  }

  const renderedMetrics = renderSystemSegments(
    options.metricSegments,
    metricWidth,
  );
  const gap = Math.max(
    options.width - measureVisibleLength(renderedMetrics) - trailingWidth,
    minimumGap,
  );

  return `${renderedMetrics}${" ".repeat(gap)}${options.trailingSegment}`;
};

const compactMetricDetail = (metric: DashboardUsageMetric): string => {
  const detail = metric.detail
    .replace("host metric unavailable", "host n/a")
    .replace("busy (host metric unavailable)", "busy")
    .replace(" / ", "/");

  if (metric.label === "CPU" && metric.percent !== null) {
    return "";
  }

  return detail;
};

const buildSystemMetricBar = (
  metric: DashboardUsageMetric,
  color: string,
): string => {
  const detail = compactMetricDetail(metric);
  const detailSuffix =
    detail.length === 0
      ? ""
      : ` ${wrapDashboardSubdued(escapeMarkupBraces(detail))}`;

  if (metric.percent === null) {
    return `{bold}{${color}-fg}${metric.label}{/${color}-fg}{/bold}${detailSuffix}`;
  }

  const filled = Math.round(
    (metric.percent / 100) * DASHBOARD_SYSTEM_BAR_WIDTH,
  );
  const bar = `${"█".repeat(filled)}${"░".repeat(DASHBOARD_SYSTEM_BAR_WIDTH - filled)}`;

  return `{bold}{${color}-fg}${metric.label}{/${color}-fg}{/bold} {${color}-fg}${bar}{/${color}-fg} ${metric.percent}%${detailSuffix}`;
};

const compactAiDetail = (status: DashboardAiStatus): string => {
  const detail = status.detail.trim();

  if (
    detail.length === 0 ||
    /^(Model loaded|Model installed but idle|Service reachable|Cloud API reachable|Gateway reachable)$/i.test(
      detail,
    )
  ) {
    return "";
  }

  if (/subscription required/i.test(detail)) {
    return "sub req · upgrade/switch";
  }

  if (/authentication failed/i.test(detail)) {
    return "auth failed · check key";
  }

  if (/access was denied/i.test(detail)) {
    return "access denied";
  }

  if (/not installed/i.test(detail)) {
    return "pull locally";
  }

  if (/unavailable/i.test(detail)) {
    return "model n/a · switch model";
  }

  if (/timed out/i.test(detail)) {
    return "timeout";
  }

  return truncate(detail, 28);
};

const resolveAiPhase = (
  status: DashboardAiStatus,
): { label: string; color: string } => {
  const detail = status.detail.trim();

  if (
    /subscription required|authentication failed|access was denied/i.test(
      detail,
    )
  ) {
    return { label: "blocked", color: "red" };
  }

  if (/timed out/i.test(detail)) {
    return { label: "timeout", color: "red" };
  }

  if (!status.reachable) {
    return { label: "down", color: "red" };
  }

  if (status.loaded === true) {
    return { label: "loaded", color: "green" };
  }

  if (status.loaded === false) {
    return status.modelAvailable === true
      ? { label: "idle", color: "yellow" }
      : { label: "missing", color: "red" };
  }

  if (status.loaded === null) {
    if (status.modelAvailable === false) {
      return { label: "missing", color: "red" };
    }

    return {
      label: status.provider === "ollama" ? "cloud" : "api",
      color: "cyan",
    };
  }

  if (status.modelAvailable === true) {
    return { label: "ready", color: "green" };
  }

  if (status.modelAvailable === false) {
    return { label: "missing", color: "red" };
  }

  return {
    label: status.provider === "ollama" ? "cloud" : "api",
    color: "cyan",
  };
};

const renderAiStatus = (status: DashboardAiStatus): string => {
  if (!status.enabled) {
    return `{bold}${wrapDashboardSubdued("AI")}{/bold} ${wrapDashboardSubdued("off")}`;
  }

  const phase = resolveAiPhase(status);
  const latency =
    status.latencyMs === null
      ? ""
      : wrapDashboardSubdued(`net ${Math.round(status.latencyMs)}ms`);
  const detail = compactAiDetail(status);
  const detailSuffix =
    detail.length === 0 ? "" : wrapDashboardSubdued(escapeMarkupBraces(detail));

  return [
    `{bold}{cyan-fg}AI{/cyan-fg}{/bold}`,
    `{bold}{white-fg}${escapeMarkupBraces(truncate(status.model, 18))}{/white-fg}{/bold}`,
    `{${phase.color}-fg}${phase.label}{/${phase.color}-fg}`,
    latency,
    detailSuffix,
  ]
    .filter((part) => part.length > 0)
    .join(" ");
};

export const renderSystemStats = (
  snapshot: DashboardSystemSnapshot,
  options: { width?: number } = {},
): string => {
  const updatedAt = new Date(snapshot.updatedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return renderSystemStatsLayout({
    metricSegments: [
      buildSystemMetricBar(snapshot.cpu, "cyan"),
      buildSystemMetricBar(snapshot.ram, "green"),
      buildSystemMetricBar(snapshot.gpu, "yellow"),
      buildSystemMetricBar(snapshot.disk, "magenta"),
      renderAiStatus(snapshot.ai),
    ],
    trailingSegment: wrapDashboardSubdued(`sample ${updatedAt}`),
    width: options.width,
  });
};
