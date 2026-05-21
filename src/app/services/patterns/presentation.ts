import { readCatalog } from "@/app/catalog/catalogReader";

type PatternMetadata = {
  summary: string[];
  example: string[];
  keyTypes: Array<{
    name: string;
    role: string;
  }>;
};

const RUN_SNAPSHOT_LINE_LIMIT = 6;
const RUN_SNAPSHOT_WIDTH = 78;

const truncate = (value: string, width: number): string => {
  if (value.length <= width) {
    return value;
  }

  return `${value.slice(0, Math.max(width - 1, 1))}…`;
};

const buildSection = (title: string, lines: string[]): string[] => {
  if (lines.length === 0) {
    return [];
  }

  return [title, ...lines.map((line) => `- ${line}`)];
};

const getPatternMetadata = (
  patternKey: string,
): PatternMetadata | undefined => {
  const section = readCatalog().sections.find(
    (entry) => entry.section === "patterns",
  );
  if (section === undefined) {
    return undefined;
  }

  for (const category of section.categories) {
    const item = category.items.find(
      (candidate) => candidate.key === patternKey,
    );
    if (item !== undefined) {
      const patternRecord = item.meta as { meta?: PatternMetadata };
      return patternRecord.meta;
    }
  }

  return undefined;
};

const buildPatternSections = (patternKey: string): string[] | undefined => {
  const metadata = getPatternMetadata(patternKey);

  if (metadata === undefined) {
    return undefined;
  }

  return [
    ...buildSection("Intent", metadata.summary),
    "",
    ...buildSection("Bare example", metadata.example),
    "",
    ...buildSection(
      "Key classes",
      metadata.keyTypes.map(({ name, role }) => `${name}: ${role}`),
    ),
  ];
};

export const buildPatternMenuDetails = (
  patternKey: string,
): string[] | undefined => {
  return buildPatternSections(patternKey);
};

export const buildPatternNextStepHeader = (
  patternKey: string,
): string[] | undefined => {
  return buildPatternSections(patternKey);
};

export const buildPatternRunLog = (lastRunLines: string[]): string[] => {
  return lastRunLines
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .slice(-RUN_SNAPSHOT_LINE_LIMIT)
    .map((line) => truncate(line, RUN_SNAPSHOT_WIDTH));
};
