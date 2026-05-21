import { randomUUID } from "node:crypto";
import type {
  DashboardMenuItem,
  DashboardWorkflowToken,
} from "@/app/dashboard/types";
import { serializeDashboardMenuDetails } from "@/app/runtime/dashboard/menuMetadata";
import { selectRenderedLessonLines, type AppState } from "@/app/state";
import type {
  ConfirmState,
  DashboardState,
  InteractionState,
  MenuItemView,
} from "@/app/dashboard/ink/types";

export const buildMenuItems = (
  items: DashboardMenuItem[],
): { itemsByKey: Map<string, unknown>; viewItems: MenuItemView[] } => {
  return {
    itemsByKey: new Map(items.map((item) => [item.key, item])),
    viewItems: items.map((item) => ({
      key: item.key,
      label: item.label,
      hint: item.hint,
      details: item.details,
      lead: item.lead,
      chartPreview: item.chartPreview,
      detailsView: serializeDashboardMenuDetails(item),
    })),
  };
};

export const toDashboardState = (state: AppState): DashboardState => {
  return {
    baseMode: state.navigation.baseMode,
    breadcrumb: state.navigation.breadcrumb,
    activeLearningMode: state.navigation.activeLearningMode,
    lessonTitle: state.lesson.title,
    lessonRenderer: state.lesson.renderer,
    lessonLines: selectRenderedLessonLines(state),
    lessonScroll: state.lesson.scroll,
    menuDetailsScroll: state.panels.menuDetailsScroll,
    sidePaneScroll: state.panels.sidePaneScroll,
    logLines: state.log.lines,
    logScroll: state.log.scroll,
    sideMetrics: state.panels.sideMetrics,
    auxiliaryPanel: state.panels.auxiliaryPanel,
    systemSnapshot: state.system.snapshot,
    mirrorConsoleToLesson: state.lesson.mirrorConsoleToLesson,
    session: {
      active: state.session.active,
      title: state.session.title,
      preview: state.session.preview,
      chart: state.session.chart,
    },
    interaction: state.session.interaction as InteractionState,
    confirm: state.session.confirm as ConfirmState | null,
  };
};

export const createRequestId = (prefix: string): string => {
  return `${prefix}-${randomUUID()}`;
};

export const createScreenToken = (
  isActive: () => boolean,
): DashboardWorkflowToken => {
  return {
    isActive,
  };
};
