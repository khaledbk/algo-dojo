import type {
  DashboardBenchmarkChart,
  DashboardComparisonChart,
  DashboardMenuNavigation,
  DashboardPromptOptions,
} from "@/app/dashboard/types";
import type { ConfirmActionOptions, DemoChartPreview } from "@/app/types/demo";
import type {
  AlgorithmTopicCategory,
  LearningMode,
  TopicGroup,
} from "@/app/types/topic";

export type SerializedModeSummary = {
  mode: LearningMode;
  hint?: string;
};

export type SerializedTopicSummary = {
  key: string;
  label: string;
  group: TopicGroup;
  algorithmCategory?: AlgorithmTopicCategory;
  category?: string;
  description: string;
  hint?: string;
  detailsRows?: Array<[string, string]>;
  modes: SerializedModeSummary[];
};

export type DashboardMenuDetailsView =
  | {
      kind: "topics";
      topics: SerializedTopicSummary[];
    }
  | {
      kind: "topic";
      topic: SerializedTopicSummary;
    };

export type AppMenuItemView = {
  key: string;
  label: string;
  hint?: string;
  details?: string | string[];
  lead?: string | string[];
  chartPreview?: DemoChartPreview;
  detailsView?: DashboardMenuDetailsView;
};

export type AppMenuState = {
  kind: "menu";
  requestId: string;
  title: string;
  items: AppMenuItemView[];
  navigation?: DashboardMenuNavigation;
  selectedIndex: number;
  resolving: boolean;
};

export type AppPromptState = {
  kind: "prompt";
  requestId: string;
  prompt: string;
  options?: DashboardPromptOptions;
  value: string;
  submitted: boolean;
};

export type AppContinueState = {
  kind: "continue";
  requestId: string;
  readyAt: number;
};

export type AppBenchmarkNextState = {
  kind: "benchmarkNext";
  requestId: string;
};

export type AppInteractionState =
  | AppMenuState
  | AppPromptState
  | AppContinueState
  | AppBenchmarkNextState
  | null;

export type AppConfirmState = {
  requestId: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  selectedIndex: number;
};

export type AppChartState =
  | {
      kind: "benchmark";
      chart: DashboardBenchmarkChart;
      tableOffset: number;
    }
  | {
      kind: "comparison";
      chart: DashboardComparisonChart;
      tableOffset: number;
    }
  | null;

export type SessionState = {
  active: boolean;
  title: string | undefined;
  preview: DemoChartPreview | undefined;
  chart: AppChartState;
  interaction: AppInteractionState;
  confirm: AppConfirmState | null;
};

export type ConfirmActionRequest = {
  requestId: string;
} & Omit<ConfirmActionOptions, "message"> & {
    message: string;
  };
