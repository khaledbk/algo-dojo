import { createActor } from "xstate";
import type {
  DashboardBenchmarkChart,
  DashboardComparisonChart,
  DashboardMenuItem,
  DashboardMenuNavigation,
  DashboardPromptOptions,
} from "@/app/dashboard/types";
import { navigationActions, sessionActions, type AppStore } from "@/app/state";
import { benchmarkChartWorkflowMachine } from "@/app/workflows/shell/benchmarkChartMachine";
import { benchmarkNextStepWorkflowMachine } from "@/app/workflows/shell/benchmarkNextStepMachine";
import { comparisonChartWorkflowMachine } from "@/app/workflows/shell/comparisonChartMachine";
import { confirmWorkflowMachine } from "@/app/workflows/shell/confirmMachine";
import { continueWorkflowMachine } from "@/app/workflows/shell/continueMachine";
import { menuWorkflowMachine } from "@/app/workflows/shell/menuMachine";
import { promptWorkflowMachine } from "@/app/workflows/shell/promptMachine";
import type { ConfirmActionOptions } from "@/app/types/demo";
import {
  buildMenuItems,
  createRequestId,
} from "@/app/dashboard/ink/stateAdapter";
import type { DashboardState } from "@/app/dashboard/ink/types";

type DeferredMenuRequest = {
  itemsByKey: Map<string, unknown>;
  requestId: string;
  resolve: (value: unknown | "back" | "exit") => void;
};

type DeferredPromptRequest = {
  reject: (error: unknown) => void;
  resolve: (value: string | "back") => void;
};

type DeferredContinueRequest = {
  reject: (error: unknown) => void;
  resolve: () => void;
};

type DeferredBenchmarkNextRequest = {
  resolve: (value: "rerun" | "back" | "exit") => void;
};

type DeferredConfirmRequest = {
  resolve: (value: boolean) => void;
};

export class DashboardInteractionCoordinator {
  private readonly benchmarkChartActor = createActor(
    benchmarkChartWorkflowMachine,
  );
  private readonly benchmarkNextActor = createActor(
    benchmarkNextStepWorkflowMachine,
  );
  private readonly comparisonChartActor = createActor(
    comparisonChartWorkflowMachine,
  );
  private readonly confirmActor = createActor(confirmWorkflowMachine);
  private readonly continueActor = createActor(continueWorkflowMachine);
  private readonly menuActor = createActor(menuWorkflowMachine);
  private readonly promptActor = createActor(promptWorkflowMachine);
  private pendingBenchmarkNextRequests = new Map<
    string,
    DeferredBenchmarkNextRequest
  >();
  private pendingConfirmRequests = new Map<string, DeferredConfirmRequest>();
  private pendingContinueRequests = new Map<string, DeferredContinueRequest>();
  private pendingMenuRequest: DeferredMenuRequest | undefined;
  private pendingPromptRequests = new Map<string, DeferredPromptRequest>();

  constructor(
    private readonly store: AppStore,
    private readonly getState: () => DashboardState,
    private readonly invalidateScreen: () => void,
  ) {
    this.menuActor.start();
    this.promptActor.start();
    this.continueActor.start();
    this.confirmActor.start();
    this.benchmarkChartActor.start();
    this.comparisonChartActor.start();
    this.benchmarkNextActor.start();
  }

  destroy(error: unknown): void {
    this.resolvePendingInteractionsForDestroy(error);
    this.menuActor.stop();
    this.promptActor.stop();
    this.continueActor.stop();
    this.confirmActor.stop();
    this.benchmarkChartActor.stop();
    this.comparisonChartActor.stop();
    this.benchmarkNextActor.stop();
  }

  showMenu<T extends DashboardMenuItem>(
    title: string,
    items: T[],
    navigation?: DashboardMenuNavigation,
  ): Promise<T | "back" | "exit"> {
    this.invalidateScreen();
    const requestId = createRequestId("menu");
    const { itemsByKey, viewItems } = buildMenuItems(items);

    this.menuActor.send({
      type: "OPEN",
      title,
      itemCount: viewItems.length,
      selectedIndex: 0,
    } as never);
    this.pendingMenuRequest = {
      requestId,
      itemsByKey,
      resolve: () => undefined as never,
    };

    this.store.dispatch(navigationActions.setBaseMode("menu"));
    this.store.dispatch(
      sessionActions.setInteraction({
        kind: "menu",
        requestId,
        title,
        items: viewItems,
        navigation,
        selectedIndex: 0,
        resolving: false,
      }),
    );

    return new Promise<T | "back" | "exit">((resolve) => {
      this.pendingMenuRequest = {
        requestId,
        itemsByKey,
        resolve: resolve as DeferredMenuRequest["resolve"],
      };
    });
  }

  moveMenuSelection(delta: number): void {
    this.menuActor.send({ type: "MOVE", delta } as never);
    this.store.dispatch(sessionActions.moveMenuSelection(delta));
  }

  setMenuSelection(index: number): void {
    this.menuActor.send({ type: "SET_INDEX", index } as never);
    this.store.dispatch(sessionActions.setMenuSelection(index));
  }

  markMenuResolving(): void {
    this.store.dispatch(sessionActions.markMenuResolving());
  }

  resolveSelectedMenuItem(): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "menu") {
      return;
    }

    const pending = this.pendingMenuRequest;
    if (pending === undefined || pending.requestId !== interaction.requestId) {
      return;
    }

    const item = interaction.items[interaction.selectedIndex];
    this.menuActor.send({ type: "SUBMIT" } as never);
    this.markMenuResolving();
    this.menuActor.send({ type: "RESOLVE" } as never);
    pending.resolve(
      (pending.itemsByKey.get(item?.key ?? "") as never) ?? "back",
    );
    this.pendingMenuRequest = undefined;
  }

  resolveMenuBack(): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "menu") {
      return;
    }

    const pending = this.pendingMenuRequest;
    if (pending === undefined || pending.requestId !== interaction.requestId) {
      return;
    }

    this.menuActor.send({ type: "BACK" } as never);
    this.markMenuResolving();
    pending.resolve("back");
    this.pendingMenuRequest = undefined;
  }

  resolveMenuExit(): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "menu") {
      return;
    }

    const pending = this.pendingMenuRequest;
    if (pending === undefined || pending.requestId !== interaction.requestId) {
      return;
    }

    this.menuActor.send({ type: "EXIT" } as never);
    this.markMenuResolving();
    pending.resolve("exit");
    this.pendingMenuRequest = undefined;
  }

  promptText(
    prompt: string,
    options?: DashboardPromptOptions,
  ): Promise<string | "back"> {
    const requestId = createRequestId("prompt");
    this.promptActor.send({
      type: "OPEN",
      prompt,
      value: "",
    } as never);
    this.store.dispatch(
      sessionActions.setInteraction({
        kind: "prompt",
        requestId,
        prompt,
        options,
        value: "",
        submitted: false,
      }),
    );

    return new Promise((resolve, reject) => {
      this.pendingPromptRequests.set(requestId, { resolve, reject });
    });
  }

  replacePromptValue(value: string): void {
    this.promptActor.send({ type: "REPLACE", value } as never);
    this.store.dispatch(sessionActions.replacePromptValue(value));
  }

  appendPromptValue(value: string): void {
    this.promptActor.send({ type: "TYPE", text: value } as never);
    this.store.dispatch(sessionActions.appendPromptValue(value));
  }

  trimPromptValue(): void {
    this.promptActor.send({ type: "TRIM" } as never);
    this.store.dispatch(sessionActions.trimPromptValue());
  }

  submitPromptValue(): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "prompt" || interaction.requestId === undefined) {
      return;
    }

    const pending = this.pendingPromptRequests.get(interaction.requestId);
    if (pending === undefined) {
      return;
    }

    this.promptActor.send({ type: "SUBMIT" } as never);
    this.store.dispatch(
      sessionActions.markPromptSubmitted({
        clearValue: interaction.options?.clearOnSubmit === true,
      }),
    );
    this.promptActor.send({ type: "COMPLETE" } as never);
    pending.resolve(interaction.value);
    this.pendingPromptRequests.delete(interaction.requestId);
  }

  resolvePromptBack(): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "prompt" || interaction.requestId === undefined) {
      return;
    }

    const pending = this.pendingPromptRequests.get(interaction.requestId);
    if (pending === undefined) {
      return;
    }

    this.promptActor.send({ type: "BACK" } as never);
    this.store.dispatch(sessionActions.clearInteraction());
    pending.resolve("back");
    this.pendingPromptRequests.delete(interaction.requestId);
  }

  rejectPrompt(error: unknown): void {
    const interaction = this.getState().interaction;
    if (interaction?.kind !== "prompt" || interaction.requestId === undefined) {
      return;
    }

    const pending = this.pendingPromptRequests.get(interaction.requestId);
    if (pending === undefined) {
      return;
    }

    this.promptActor.send({ type: "BACK" } as never);
    this.store.dispatch(sessionActions.clearInteraction());
    pending.reject(error);
    this.pendingPromptRequests.delete(interaction.requestId);
  }

  waitForContinue(): Promise<void> {
    const requestId = createRequestId("continue");
    const readyAt = Date.now() + 250;
    this.continueActor.send({ type: "ARM", readyAt } as never);
    this.store.dispatch(
      sessionActions.setInteraction({
        kind: "continue",
        requestId,
        readyAt,
      }),
    );

    return new Promise((resolve, reject) => {
      this.pendingContinueRequests.set(requestId, { resolve, reject });
    });
  }

  resolveContinue(): void {
    const interaction = this.getState().interaction;
    if (
      interaction?.kind !== "continue" ||
      interaction.requestId === undefined
    ) {
      return;
    }

    const pending = this.pendingContinueRequests.get(interaction.requestId);
    if (pending === undefined) {
      return;
    }

    this.continueActor.send({ type: "CONTINUE" } as never);
    this.store.dispatch(sessionActions.clearInteraction());
    pending.resolve();
    this.pendingContinueRequests.delete(interaction.requestId);
  }

  rejectContinue(error: unknown): void {
    const interaction = this.getState().interaction;
    if (
      interaction?.kind !== "continue" ||
      interaction.requestId === undefined
    ) {
      return;
    }

    const pending = this.pendingContinueRequests.get(interaction.requestId);
    if (pending === undefined) {
      return;
    }

    this.continueActor.send({ type: "RESET" } as never);
    this.store.dispatch(sessionActions.clearInteraction());
    pending.reject(error);
    this.pendingContinueRequests.delete(interaction.requestId);
  }

  waitForBenchmarkNextStep(): Promise<"rerun" | "back" | "exit"> {
    const requestId = createRequestId("benchmark-next");
    this.benchmarkNextActor.send({ type: "OPEN" } as never);
    this.store.dispatch(
      sessionActions.setInteraction({
        kind: "benchmarkNext",
        requestId,
      }),
    );

    return new Promise((resolve) => {
      this.pendingBenchmarkNextRequests.set(requestId, { resolve });
    });
  }

  resolveBenchmarkNextStep(value: "rerun" | "back" | "exit"): void {
    const interaction = this.getState().interaction;
    if (
      interaction?.kind !== "benchmarkNext" ||
      interaction.requestId === undefined
    ) {
      return;
    }

    const pending = this.pendingBenchmarkNextRequests.get(
      interaction.requestId,
    );
    if (pending === undefined) {
      return;
    }

    const eventType =
      value === "rerun"
        ? "CHOOSE_RERUN"
        : value === "back"
          ? "CHOOSE_BACK"
          : "CHOOSE_EXIT";
    this.benchmarkNextActor.send({ type: eventType } as never);
    this.store.dispatch(sessionActions.clearInteraction());
    pending.resolve(value);
    this.pendingBenchmarkNextRequests.delete(interaction.requestId);
  }

  showBenchmarkChart(chart: DashboardBenchmarkChart): void {
    this.invalidateScreen();
    this.benchmarkChartActor.send({
      type: "SHOW",
      title: chart.title,
    } as never);
    this.store.dispatch(navigationActions.setBaseMode("chart"));
    this.store.dispatch(sessionActions.showBenchmarkChart(chart));
  }

  showComparisonChart(chart: DashboardComparisonChart): void {
    this.invalidateScreen();
    this.comparisonChartActor.send({
      type: "SHOW",
      title: chart.title,
    } as never);
    this.store.dispatch(navigationActions.setBaseMode("chart"));
    this.store.dispatch(sessionActions.showComparisonChart(chart));
  }

  incrementChartTableOffset(delta: number, maxOffset: number): void {
    const chart = this.getState().session.chart;
    if (chart === null) {
      return;
    }

    const actor =
      chart.kind === "benchmark"
        ? this.benchmarkChartActor
        : this.comparisonChartActor;
    actor.send({ type: "SCROLL_TABLE", delta, maxOffset } as never);
    this.store.dispatch(
      sessionActions.incrementChartTableOffset({
        delta,
        maxOffset,
      }),
    );
  }

  endAlgorithmSession(): void {
    const chart = this.getState().session.chart;
    if (chart?.kind === "benchmark") {
      this.benchmarkChartActor.send({ type: "CLOSE" } as never);
    }
    if (chart?.kind === "comparison") {
      this.comparisonChartActor.send({ type: "CLOSE" } as never);
    }
  }

  requestConfirm(
    message: string,
    options?: Omit<ConfirmActionOptions, "message">,
  ): Promise<boolean> {
    const requestId = createRequestId("confirm");
    this.confirmActor.send({
      type: "OPEN",
      message,
      confirmLabel: options?.confirmLabel,
      cancelLabel: options?.cancelLabel,
    } as never);
    this.store.dispatch(
      sessionActions.setConfirm({
        requestId,
        message,
        confirmLabel: options?.confirmLabel,
        cancelLabel: options?.cancelLabel,
      }),
    );

    return new Promise((resolve) => {
      this.pendingConfirmRequests.set(requestId, { resolve });
    });
  }

  moveConfirmSelection(direction: "previous" | "next"): void {
    this.confirmActor.send({
      type: direction === "previous" ? "SELECT_PREVIOUS" : "SELECT_NEXT",
    } as never);
    this.store.dispatch(
      sessionActions.moveConfirmSelection(
        direction === "previous" ? "previous" : "next",
      ),
    );
  }

  handleConfirmResult(value: boolean): void {
    const confirm = this.getState().confirm;
    if (confirm === null || confirm.requestId === undefined) {
      return;
    }

    const pending = this.pendingConfirmRequests.get(confirm.requestId);
    if (pending === undefined) {
      return;
    }

    this.confirmActor.send({ type: value ? "SUBMIT" : "CANCEL" } as never);
    this.store.dispatch(sessionActions.setConfirm(null));
    pending.resolve(value);
    this.pendingConfirmRequests.delete(confirm.requestId);
  }

  private resolvePendingInteractionsForDestroy(error: unknown): void {
    this.pendingMenuRequest?.resolve("exit");
    this.pendingMenuRequest = undefined;

    for (const pending of this.pendingPromptRequests.values()) {
      pending.reject(error);
    }
    this.pendingPromptRequests.clear();

    for (const pending of this.pendingContinueRequests.values()) {
      pending.reject(error);
    }
    this.pendingContinueRequests.clear();

    for (const pending of this.pendingBenchmarkNextRequests.values()) {
      pending.resolve("exit");
    }
    this.pendingBenchmarkNextRequests.clear();

    for (const pending of this.pendingConfirmRequests.values()) {
      pending.resolve(false);
    }
    this.pendingConfirmRequests.clear();
  }
}
