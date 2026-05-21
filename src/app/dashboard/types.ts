import type {
  ConfirmActionOptions,
  DemoChartPreview,
  PromptQuestionOptions,
} from "@/app/types/demo";
import type { LearningMode } from "@/app/types/topic";

export type DashboardWorkflowToken = {
  isActive(): boolean;
};

export type DashboardMenuItem = {
  key: string;
  label: string;
  hint?: string;
  details?: string | string[];
  lead?: string | string[];
  chartPreview?: DemoChartPreview;
};

export type DashboardMenuNavigation = {
  backLabel?: string;
  exitLabel?: string;
  confirmExit?: ConfirmActionOptions;
  headerNote?: string | string[];
  preserveSidePane?: boolean;
  auxiliaryPanel?: DashboardAuxiliaryPanel | null;
};

export type DashboardAuxiliaryPanel = {
  title: string;
  lines: string[];
  tone?: "red" | "green" | "yellow" | "blue" | "magenta" | "cyan";
  preserveFormatting?: boolean;
};

export type DashboardSideMetrics = {
  title: string;
  stageLabel?: string;
  rows: Array<[string, string]>;
  progressPercent?: number;
  primaryMetricLabel?: string;
  primaryMetricPercent?: number;
  detailLines?: string[];
};

export type DashboardBenchmarkChart = {
  title: string;
  notes: string[];
  measured: { x: string[]; y: number[] };
  expected: { label: string; x: string[]; y: number[] };
  table: { headers: string[]; rows: string[][] };
  bars: { titles: string[]; data: number[] };
};

export type DashboardComparisonChart = {
  title: string;
  notes: string[];
  series: Array<{ title: string; x: string[]; y: number[] }>;
  table: { headers: string[]; rows: string[][] };
  bars: { titles: string[]; data: number[] };
};

export type DashboardPromptOptions = {
  backLabel?: string;
  hint?: string;
  promptStyle?: "default" | "assistant";
  promptPane?: "main" | "side";
  clearOnSubmit?: boolean;
} & PromptQuestionOptions;

export type DashboardLessonRenderer = "prose" | "code";

export type DashboardLessonOptions = {
  followConsole?: boolean;
  renderer?: DashboardLessonRenderer;
};

export interface AppDashboard {
  readonly available: boolean;
  confirmAction(
    message: string,
    options?: Omit<ConfirmActionOptions, "message">,
  ): Promise<boolean>;
  setBreadcrumb(parts: string[]): void;
  showMenu<T extends DashboardMenuItem>(
    title: string,
    items: T[],
    navigation?: DashboardMenuNavigation,
  ): Promise<T | "back" | "exit">;
  showLesson(
    title: string,
    body: string | string[],
    options?: DashboardLessonOptions,
  ): void;
  appendLessonLines(body: string | string[]): void;
  getLessonLines(): string[];
  upsertLessonSection(id: string, body: string | string[]): void;
  removeLessonSection(id: string): void;
  setSideMetrics(metrics: DashboardSideMetrics | null): void;
  setAuxiliaryPanel(panel: DashboardAuxiliaryPanel | null): void;
  promptText(
    prompt: string,
    options?: DashboardPromptOptions,
  ): Promise<string | "back">;
  waitForContinue(): Promise<void>;
  waitForBenchmarkNextStep(): Promise<"rerun" | "back" | "exit">;
  showBenchmarkChart(chart: DashboardBenchmarkChart): Promise<void>;
  showComparisonChart(chart: DashboardComparisonChart): Promise<void>;
  setActiveLearningMode(mode: LearningMode | undefined): void;
  beginAlgorithmSession(title: string, preview?: DemoChartPreview): void;
  endAlgorithmSession(): void;
  createWorkflowToken(scope?: string): DashboardWorkflowToken;
  startLogSection(title: string): void;
  startActivitySpinner(message: string): () => void;
  log(message: string): void;
  destroy(): void;
}
