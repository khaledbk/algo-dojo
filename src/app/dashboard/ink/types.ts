import type { DashboardMode } from "@/app/dashboard/shared/runtimeTypes";
import type {
  DashboardAuxiliaryPanel,
  DashboardLessonRenderer,
  DashboardSideMetrics,
} from "@/app/dashboard/types";
import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";
import type {
  AppBenchmarkNextState,
  AppChartState,
  AppConfirmState,
  AppContinueState,
  AppMenuItemView,
  AppMenuState,
  AppPromptState,
} from "@/app/state/session/types";
import type { DemoChartPreview } from "@/app/types/demo";
import type { LearningMode } from "@/app/types/topic";

export type MenuItemView = AppMenuItemView & {
  original?: unknown;
};

export type MenuState = Omit<AppMenuState, "items" | "requestId"> & {
  items: MenuItemView[];
  requestId?: string;
  resolve?: (value: unknown | "back" | "exit") => void;
};

export type PromptState = Omit<AppPromptState, "requestId"> & {
  requestId?: string;
  reject?: (error: unknown) => void;
  resolve?: (value: string | "back") => void;
};

export type ContinueState = Omit<AppContinueState, "requestId"> & {
  requestId?: string;
  reject?: (error: unknown) => void;
  resolve?: () => void;
};

export type BenchmarkNextState = Omit<AppBenchmarkNextState, "requestId"> & {
  requestId?: string;
  resolve?: (value: "rerun" | "back" | "exit") => void;
};

export type InteractionState =
  | MenuState
  | PromptState
  | ContinueState
  | BenchmarkNextState
  | null;

export type ConfirmState = Omit<AppConfirmState, "requestId"> & {
  requestId?: string;
  resolve?: (value: boolean) => void;
};

export type ChartState = AppChartState;

export type DashboardState = {
  baseMode: Exclude<DashboardMode, "prompt" | "confirm">;
  breadcrumb: string[];
  activeLearningMode: LearningMode | undefined;
  lessonTitle: string;
  lessonRenderer: DashboardLessonRenderer;
  lessonLines: string[];
  lessonScroll: number;
  menuDetailsScroll: number;
  sidePaneScroll: number;
  logLines: string[];
  logScroll: number;
  sideMetrics: DashboardSideMetrics | null;
  auxiliaryPanel: DashboardAuxiliaryPanel | null;
  systemSnapshot: DashboardSystemSnapshot;
  mirrorConsoleToLesson: boolean;
  session: {
    active: boolean;
    title: string | undefined;
    preview: DemoChartPreview | undefined;
    chart: ChartState;
  };
  interaction: InteractionState;
  confirm: ConfirmState | null;
};
