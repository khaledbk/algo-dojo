import Table from "cli-table3";
import { getAppDashboard } from "@/app/appDashboard";
import { getComplexityName } from "@/app/constants/algorithms";
import {
  formatComparisonChartHeading,
  formatComparisonHeading,
  formatMeasuredChartHeading,
  formatNormalizedYAxisLabel,
  formatTimingSamplesHeading,
  TRANSCRIPT_COPY,
  TRANSCRIPT_DELAYS,
} from "@/app/constants/transcript";
import { formatBullet, formatLabelValue, theme } from "@/utils/terminalTheme";
import { supportsRawTerminal, wait } from "@/app/shell/runtime";
import {
  showBenchmarkChart,
  showComparisonChart,
} from "@/app/presenters/dashboard/charts";
import type { TranscriptSpeed } from "@/app/types/demo";
import type {
  AlgorithmDefinitionBase,
  BenchmarkPoint,
  ComparisonDefinition,
  ComplexityOrder,
  SearchAlgorithmDefinition,
  SortAlgorithmDefinition,
} from "@/app/types/algorithms";

export const renderLearningIntro = async (
  algorithm: AlgorithmDefinitionBase,
  transcriptSpeed: TranscriptSpeed,
): Promise<void> => {
  await writeTranscriptLine(
    theme.description(algorithm.description),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    theme.section(TRANSCRIPT_COPY.learningNotesHeading),
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );

  for (const note of algorithm.learningNotes) {
    await writeTranscriptLine(formatBullet(note), transcriptSpeed);
  }

  await writeTranscriptLine(
    theme.section(TRANSCRIPT_COPY.complexitySummaryHeading),
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );
  await writeTranscriptLine(
    formatBullet(`Technique: ${algorithm.technique}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(`Best case: ${algorithm.complexity.bestCase}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(`Average case: ${algorithm.complexity.averageCase}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(`Worst case: ${algorithm.complexity.worstCase}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(`Auxiliary space: ${algorithm.complexity.auxiliarySpace}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(
      `Growth category: ${getComplexityName(algorithm.complexity.graphOrder)}`,
    ),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatBullet(`Graph shape rendered: ${algorithm.complexity.graphOrder}`),
    transcriptSpeed,
  );

  if (isSortAlgorithmDefinition(algorithm)) {
    await writeTranscriptLine(
      formatBullet(`Stable: ${algorithm.isStable ? "yes" : "no"}`),
      transcriptSpeed,
    );
    await writeTranscriptLine(
      formatBullet(`In place: ${algorithm.isInPlace ? "yes" : "no"}`),
      transcriptSpeed,
    );
  }

  if (isSearchAlgorithmDefinition(algorithm)) {
    await writeTranscriptLine(
      formatBullet(
        `Requires sorted input: ${algorithm.requiresSortedInput ? "yes" : "no"}`,
      ),
      transcriptSpeed,
    );
  }
};

export const renderBenchmarkReport = async (
  title: string,
  graphOrder: ComplexityOrder,
  benchmarkPoints: BenchmarkPoint[],
  transcriptSpeed: TranscriptSpeed,
): Promise<void> => {
  await writeTranscriptLine(
    `\n${theme.section(formatTimingSamplesHeading(title))}`,
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );
  const benchmarkTable = new Table({
    head: [
      theme.tableHeader("size"),
      theme.tableHeader("avg ms"),
      theme.tableHeader("theoretical order"),
    ],
    colAligns: ["right", "right", "left"],
    style: {
      head: [],
      border: [],
    },
  });

  for (const point of benchmarkPoints) {
    benchmarkTable.push([
      theme.value(String(point.size)),
      theme.value(formatMilliseconds(point.elapsedMs)),
      theme.graphExpected(graphOrder),
    ]);
  }

  const dashboard = getAppDashboard();
  const rendersInlineDashboard =
    dashboard !== undefined && dashboard.available && supportsRawTerminal();

  if (rendersInlineDashboard) {
    await writeTranscriptLine(
      theme.subdued(TRANSCRIPT_COPY.benchmarkInlineDashboardNotice),
      transcriptSpeed,
    );
  } else {
    await writeTable(benchmarkTable.toString(), transcriptSpeed);
  }

  await writeTranscriptLine(
    `\n${theme.section(formatMeasuredChartHeading(title))}`,
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );
  if (supportsRawTerminal()) {
    await showBenchmarkChart({
      title,
      graphOrder,
      benchmarkPoints,
    });
  } else {
    await writeTranscriptLine(
      theme.subdued(TRANSCRIPT_COPY.benchmarkChartFallbackNotice),
      transcriptSpeed,
    );
  }
  await writeTranscriptLine(
    `${theme.label(TRANSCRIPT_COPY.legendLabel)} ${theme.graphMeasured("measured timing")} vs ${theme.graphExpected(`expected ${graphOrder} growth`)}`,
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatLabelValue(
      TRANSCRIPT_COPY.xAxisLabel,
      `input size up to ${benchmarkPoints[benchmarkPoints.length - 1].size}`,
    ),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatLabelValue(
      TRANSCRIPT_COPY.yAxisLabel,
      formatNormalizedYAxisLabel(graphOrder),
      theme.subdued,
    ),
    transcriptSpeed,
  );
};

export const renderComparisonReport = async (
  title: string,
  comparison: ComparisonDefinition[],
  transcriptSpeed: TranscriptSpeed,
): Promise<void> => {
  if (comparison.length === 0) {
    return;
  }

  const sizes = comparison[0].points.map((point) => point.size);
  const columns = comparison.map((entry) => {
    return {
      label: shortenLabel(entry.label, 9),
      values: entry.points.map((point) => formatMilliseconds(point.elapsedMs)),
      style: entry.style,
    };
  });

  await writeTranscriptLine(
    `\n${theme.section(formatComparisonHeading(title))}`,
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );
  const comparisonTable = new Table({
    head: [
      theme.tableHeader("size"),
      ...columns.map((column) => column.style(column.label)),
    ],
    style: {
      head: [],
      border: [],
    },
  });

  for (let index = 0; index < sizes.length; index += 1) {
    comparisonTable.push([
      theme.value(String(sizes[index])),
      ...columns.map((column) => column.style(column.values[index])),
    ]);
  }

  const dashboard = getAppDashboard();
  const rendersInlineDashboard =
    dashboard !== undefined && dashboard.available && supportsRawTerminal();

  if (rendersInlineDashboard) {
    await writeTranscriptLine(
      theme.subdued(TRANSCRIPT_COPY.comparisonInlineDashboardNotice),
      transcriptSpeed,
    );
  } else {
    await writeTable(comparisonTable.toString(), transcriptSpeed);
  }

  await writeTranscriptLine(
    `\n${theme.section(formatComparisonChartHeading(title))}`,
    transcriptSpeed,
    TRANSCRIPT_DELAYS[transcriptSpeed].section,
  );
  if (supportsRawTerminal()) {
    await showComparisonChart({
      title,
      comparison,
    });
  } else {
    await writeTranscriptLine(
      theme.subdued(TRANSCRIPT_COPY.comparisonChartFallbackNotice),
      transcriptSpeed,
    );
  }
  await writeTranscriptLine(
    theme.section(TRANSCRIPT_COPY.legendLabel),
    transcriptSpeed,
  );

  for (const entry of comparison) {
    await writeTranscriptLine(
      `${theme.noteBullet("-")} ${entry.style(`${entry.char} ${entry.label}`)} ${theme.subdued(`(${entry.graphOrder})`)}`,
      transcriptSpeed,
    );
  }

  await writeTranscriptLine(
    formatLabelValue("X axis:", `input size up to ${sizes[sizes.length - 1]}`),
    transcriptSpeed,
  );
  await writeTranscriptLine(
    formatLabelValue(
      "Y axis:",
      "normalized measured timing across all compared algorithms.",
      theme.subdued,
    ),
    transcriptSpeed,
  );
};

export const writeTranscriptLine = async (
  value: string,
  transcriptSpeed: TranscriptSpeed,
  delay: number = TRANSCRIPT_DELAYS[transcriptSpeed].line,
): Promise<void> => {
  console.log(value);
  await wait(delay);
};

const writeTable = async (
  tableOutput: string,
  transcriptSpeed: TranscriptSpeed,
): Promise<void> => {
  for (const line of tableOutput.split("\n")) {
    await writeTranscriptLine(
      line,
      transcriptSpeed,
      TRANSCRIPT_DELAYS[transcriptSpeed].row,
    );
  }
};

const formatMilliseconds = (value: number): string => {
  if (value >= 10) {
    return value.toFixed(2);
  }

  if (value >= 1) {
    return value.toFixed(3);
  }

  if (value >= 0.01) {
    return value.toFixed(4);
  }

  return value.toFixed(6);
};

const isSortAlgorithmDefinition = (
  algorithm: AlgorithmDefinitionBase,
): algorithm is SortAlgorithmDefinition => {
  return "isStable" in algorithm && "isInPlace" in algorithm;
};

const isSearchAlgorithmDefinition = (
  algorithm: AlgorithmDefinitionBase,
): algorithm is SearchAlgorithmDefinition => {
  return "requiresSortedInput" in algorithm;
};

const shortenLabel = (value: string, width: number): string => {
  if (value.length <= width) {
    return value;
  }

  return `${value.slice(0, width - 1)}.`;
};
