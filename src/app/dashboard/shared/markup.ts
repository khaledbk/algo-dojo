import {
  DASHBOARD_ANSI_PATTERN,
  DASHBOARD_SEMANTIC_HIGHLIGHTS,
  DASHBOARD_SGR_OPEN,
  DASHBOARD_SUBDUED_TAG,
} from "@/app/constants/dashboard";

export const escapeMarkupBraces = (value: string): string => {
  return value.replace(/\{/g, "{open}").replace(/\}/g, "{close}");
};

export const wrapDashboardSubdued = (value: string): string => {
  return `{${DASHBOARD_SUBDUED_TAG}}${value}{/${DASHBOARD_SUBDUED_TAG}}`;
};

const ansiToMarkupTags = (value: string): string => {
  const out: string[] = [];
  let lastIndex = 0;
  let openCount = 0;
  let match: RegExpExecArray | null;
  DASHBOARD_ANSI_PATTERN.lastIndex = 0;

  while ((match = DASHBOARD_ANSI_PATTERN.exec(value)) !== null) {
    if (match.index > lastIndex) {
      out.push(escapeMarkupBraces(value.slice(lastIndex, match.index)));
    }

    if (match[2] === "m") {
      const params =
        match[1].length === 0
          ? [0]
          : match[1].split(";").map((part) => Number.parseInt(part, 10));

      for (const code of params) {
        if (
          code === 0 ||
          code === 22 ||
          code === 24 ||
          code === 39 ||
          code === 49
        ) {
          while (openCount > 0) {
            out.push("{/}");
            openCount -= 1;
          }
          continue;
        }

        const tag = DASHBOARD_SGR_OPEN[code];
        if (tag !== undefined) {
          out.push(tag);
          openCount += 1;
        }
      }
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < value.length) {
    out.push(escapeMarkupBraces(value.slice(lastIndex)));
  }

  while (openCount > 0) {
    out.push("{/}");
    openCount -= 1;
  }

  return out.join("");
};

const applySemanticHighlight = (value: string): string => {
  if (value.includes("{") && value.includes("-fg}")) {
    return value;
  }

  for (const { pattern, tag } of DASHBOARD_SEMANTIC_HIGHLIGHTS) {
    if (pattern.test(value)) {
      return `{${tag}}${escapeMarkupBraces(value)}{/${tag}}`;
    }
  }

  return value;
};

export const formatDashboardLine = (value: string): string => {
  if (value.length === 0) {
    return value;
  }

  return applySemanticHighlight(ansiToMarkupTags(value));
};

export const flattenBody = (body: string | string[]): string => {
  return Array.isArray(body) ? body.join("\n") : body;
};

export const truncate = (value: string, width: number): string => {
  if (value.length <= width) {
    return value;
  }

  return `${value.slice(0, Math.max(width - 1, 1))}…`;
};

export const formatMs = (value: number): string => {
  if (!Number.isFinite(value)) {
    return "n/a";
  }
  if (value >= 100) {
    return `${value.toFixed(1)} ms`;
  }
  if (value >= 1) {
    return `${value.toFixed(2)} ms`;
  }

  return `${value.toFixed(3)} ms`;
};

export const computeSeriesStats = (
  y: number[],
): { latest: number; mean: number; growth: number } => {
  if (y.length === 0) {
    return { latest: 0, mean: 0, growth: 0 };
  }

  const latest = y[y.length - 1];
  const sum = y.reduce((acc, value) => acc + value, 0);
  const mean = sum / y.length;
  const first = y[0];
  const growth = first > 0 ? latest / first : 0;

  return { latest, mean, growth };
};

export const normalizeForLog = (parts: unknown[]): string => {
  return parts
    .map((part) => {
      if (typeof part === "string") {
        return part;
      }

      try {
        return JSON.stringify(part);
      } catch {
        return String(part);
      }
    })
    .join(" ");
};

export const markup = {
  assessment: {
    header: "Assessment Mode",
    footer: "Complete the assessment to proceed.",
  },
  challenge: {
    header: "Challenge Mode",
    footer: "Solve the challenge to proceed.",
  },
};
