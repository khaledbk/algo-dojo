import type { Key } from "ink";
import type {
  DashboardAuxiliaryPanel,
  DashboardBenchmarkChart,
  DashboardComparisonChart,
  DashboardLessonRenderer,
  DashboardMenuItem,
  DashboardMenuNavigation,
  DashboardPromptOptions,
  DashboardSideMetrics,
  DashboardWorkflowToken,
} from "@/app/dashboard/types";
import {
  createAppStore,
  lessonActions,
  logActions,
  navigationActions,
  panelsActions,
  sessionActions,
  systemActions,
  type AppState,
  type AppStore,
} from "@/app/state";
import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";
import type { LearningMode } from "@/app/types/topic";
import type { ConfirmActionOptions, DemoChartPreview } from "@/app/types/demo";
import { DashboardInteractionCoordinator } from "@/app/dashboard/ink/interactionCoordinator";
import {
  createScreenToken,
  toDashboardState,
} from "@/app/dashboard/ink/stateAdapter";
import type { DashboardState } from "@/app/dashboard/ink/types";

const DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT = 160;

export class DashboardStore {
  private destroyed = false;
  private readonly interactionCoordinator: DashboardInteractionCoordinator;
  private currentState: DashboardState;
  private readonly listeners = new Set<() => void>();
  private screenRevision = 0;
  private readonly store: AppStore;
  private readonly storeUnsubscribe: () => void;

  constructor(options?: {
    preloadedState?: Partial<AppState>;
    store?: AppStore;
  }) {
    this.store = options?.store ?? createAppStore(options?.preloadedState);
    this.currentState = toDashboardState(this.store.getState());
    this.interactionCoordinator = new DashboardInteractionCoordinator(
      this.store,
      () => this.currentState,
      () => this.invalidateScreen(),
    );
    this.storeUnsubscribe = this.store.subscribe(() => {
      this.currentState = toDashboardState(this.store.getState());
      for (const listener of this.listeners) {
        listener();
      }
    });
  }

  getState(): DashboardState {
    return this.currentState;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  createWorkflowToken(scope?: string): DashboardWorkflowToken {
    void scope;
    const revision = this.screenRevision;
    return createScreenToken(() => {
      return !this.destroyed && revision === this.screenRevision;
    });
  }

  destroy(error: unknown = new Error("Dashboard destroyed.")): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.screenRevision += 1;
    this.interactionCoordinator.destroy(error);
    this.storeUnsubscribe();
  }

  setSystemSnapshot(snapshot: DashboardSystemSnapshot): void {
    this.store.dispatch(systemActions.setSystemSnapshot(snapshot));
  }

  setBreadcrumb(parts: string[]): void {
    this.store.dispatch(navigationActions.setBreadcrumb(parts));
  }

  setActiveLearningMode(mode: LearningMode | undefined): void {
    this.store.dispatch(navigationActions.setActiveLearningMode(mode));
  }

  setLessonBaseLines(lines: string[]): void {
    this.store.dispatch(lessonActions.setLessonBaseLines(lines));
  }

  showLesson(options: {
    mirrorConsoleToLesson: boolean;
    renderer: DashboardLessonRenderer;
    title: string;
    lines: string[];
  }): void {
    this.invalidateScreen();
    this.store.dispatch(navigationActions.setBaseMode("lesson"));
    this.store.dispatch(sessionActions.clearInteraction());
    this.store.dispatch(
      lessonActions.showLesson({
        title: options.title,
        lines: options.lines,
        renderer: options.renderer,
        mirrorConsoleToLesson: options.mirrorConsoleToLesson,
      }),
    );
    this.store.dispatch(panelsActions.resetPaneScrolls());
  }

  appendLessonLines(lines: string[]): void {
    this.store.dispatch(lessonActions.appendLessonLines(lines));

    if (this.getState().lessonRenderer !== "code") {
      this.store.dispatch(
        lessonActions.setLessonScroll(Number.MAX_SAFE_INTEGER),
      );
    }
  }

  getLessonLines(): string[] {
    return [...this.store.getState().lesson.baseLines];
  }

  upsertLessonSection(id: string, lines: string[]): void {
    this.store.dispatch(
      lessonActions.upsertLessonSection({
        id,
        lines,
      }),
    );
    this.store.dispatch(lessonActions.setLessonScroll(Number.MAX_SAFE_INTEGER));
  }

  removeLessonSection(id: string): void {
    this.store.dispatch(lessonActions.removeLessonSection(id));
  }

  setSideMetrics(metrics: DashboardSideMetrics | null): void {
    this.store.dispatch(panelsActions.setSideMetrics(metrics));
    this.store.dispatch(panelsActions.setSidePaneScroll(0));
  }

  setAuxiliaryPanel(panel: DashboardAuxiliaryPanel | null): void {
    this.store.dispatch(panelsActions.setAuxiliaryPanel(panel));
  }

  replaceLogLines(lines: string[]): void {
    this.store.dispatch(
      logActions.replaceLogLines(
        lines.slice(-DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT),
      ),
    );
  }

  appendLogLine(line: string): void {
    const nextLines = [...this.store.getState().log.lines, line].slice(
      -DASHBOARD_ACTIVITY_LOG_HISTORY_LIMIT,
    );
    this.store.dispatch(logActions.replaceLogLines(nextLines));
  }

  incrementLogScroll(delta: number): void {
    this.store.dispatch(logActions.incrementLogScroll(delta));
  }

  setLessonScroll(scroll: number): void {
    this.store.dispatch(lessonActions.setLessonScroll(scroll));
  }

  incrementLessonScroll(delta: number): void {
    this.store.dispatch(lessonActions.incrementLessonScroll(delta));
  }

  setMenuDetailsScroll(scroll: number): void {
    this.store.dispatch(panelsActions.setMenuDetailsScroll(scroll));
  }

  incrementMenuDetailsScroll(delta: number): void {
    this.store.dispatch(panelsActions.incrementMenuDetailsScroll(delta));
  }

  setSidePaneScroll(scroll: number): void {
    this.store.dispatch(panelsActions.setSidePaneScroll(scroll));
  }

  incrementSidePaneScroll(delta: number): void {
    this.store.dispatch(panelsActions.incrementSidePaneScroll(delta));
  }

  showMenu<T extends DashboardMenuItem>(
    title: string,
    items: T[],
    navigation?: DashboardMenuNavigation,
  ): Promise<T | "back" | "exit"> {
    this.store.dispatch(lessonActions.setLessonScroll(0));
    this.store.dispatch(panelsActions.resetPaneScrolls());
    return this.interactionCoordinator.showMenu(title, items, navigation);
  }

  moveMenuSelection(delta: number): void {
    this.interactionCoordinator.moveMenuSelection(delta);
    this.store.dispatch(lessonActions.setLessonScroll(0));
    this.store.dispatch(panelsActions.resetPaneScrolls());
  }

  setMenuSelection(index: number): void {
    this.interactionCoordinator.setMenuSelection(index);
    this.store.dispatch(lessonActions.setLessonScroll(0));
    this.store.dispatch(panelsActions.resetPaneScrolls());
  }

  resolveSelectedMenuItem(): void {
    this.interactionCoordinator.resolveSelectedMenuItem();
  }

  resolveMenuBack(): void {
    this.interactionCoordinator.resolveMenuBack();
  }

  resolveMenuExit(): void {
    this.interactionCoordinator.resolveMenuExit();
  }

  promptText(
    prompt: string,
    options?: DashboardPromptOptions,
  ): Promise<string | "back"> {
    return this.interactionCoordinator.promptText(prompt, options);
  }

  replacePromptValue(value: string): void {
    this.interactionCoordinator.replacePromptValue(value);
  }

  appendPromptValue(value: string): void {
    this.interactionCoordinator.appendPromptValue(value);
  }

  trimPromptValue(): void {
    this.interactionCoordinator.trimPromptValue();
  }

  submitPromptValue(): void {
    this.interactionCoordinator.submitPromptValue();
  }

  resolvePromptBack(): void {
    this.interactionCoordinator.resolvePromptBack();
  }

  rejectPrompt(error: unknown): void {
    this.interactionCoordinator.rejectPrompt(error);
  }

  waitForContinue(): Promise<void> {
    return this.interactionCoordinator.waitForContinue();
  }

  resolveContinue(): void {
    this.interactionCoordinator.resolveContinue();
  }

  rejectContinue(error: unknown): void {
    this.interactionCoordinator.rejectContinue(error);
  }

  waitForBenchmarkNextStep(): Promise<"rerun" | "back" | "exit"> {
    return this.interactionCoordinator.waitForBenchmarkNextStep();
  }

  resolveBenchmarkNextStep(value: "rerun" | "back" | "exit"): void {
    this.interactionCoordinator.resolveBenchmarkNextStep(value);
  }

  showBenchmarkChart(chart: DashboardBenchmarkChart): void {
    this.interactionCoordinator.showBenchmarkChart(chart);
  }

  showComparisonChart(chart: DashboardComparisonChart): void {
    this.interactionCoordinator.showComparisonChart(chart);
  }

  incrementChartTableOffset(delta: number, maxOffset: number): void {
    this.interactionCoordinator.incrementChartTableOffset(delta, maxOffset);
  }

  beginAlgorithmSession(title: string, preview?: DemoChartPreview): void {
    this.store.dispatch(sessionActions.beginSession({ title, preview }));
  }

  endAlgorithmSession(): void {
    this.interactionCoordinator.endAlgorithmSession();
    this.store.dispatch(sessionActions.endSession());
  }

  requestConfirm(
    message: string,
    options?: Omit<ConfirmActionOptions, "message">,
  ): Promise<boolean> {
    return this.interactionCoordinator.requestConfirm(message, options);
  }

  moveConfirmSelection(direction: "previous" | "next"): void {
    this.interactionCoordinator.moveConfirmSelection(direction);
  }

  handleConfirmResult(value: boolean): void {
    this.interactionCoordinator.handleConfirmResult(value);
  }

  private invalidateScreen(): void {
    this.screenRevision += 1;
  }
}

export type {
  ConfirmState,
  DashboardState,
  MenuItemView,
  MenuState,
  PromptState,
} from "@/app/dashboard/ink/types";

export type DashboardInput = {
  input: string;
  key: Key;
};
