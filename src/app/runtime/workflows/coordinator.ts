import { createActor, type AnyActorLogic } from "xstate";
import {
  getAppStore,
  workflowsActions,
  type ActiveWorkflowProjection,
  type WorkflowProjection,
} from "@/app/state";
import {
  assessmentSessionWorkflowMachine,
  benchmarkAssistantWorkflowMachine,
  benchmarkModeWorkflowMachine,
  challengeSessionWorkflowMachine,
  examSessionWorkflowMachine,
  quizSessionWorkflowMachine,
  readModeWorkflowMachine,
  rootNavigationWorkflowMachine,
  runAssistantWorkflowMachine,
  runModeWorkflowMachine,
  scoreboardAssistantWorkflowMachine,
  scoreboardSessionWorkflowMachine,
  startupWorkflowMachine,
  traceModeWorkflowMachine,
} from "@/app/workflows";

type WorkflowEvent = {
  type: string;
  [key: string]: unknown;
};

export type LearningWorkflowKind =
  | "read"
  | "run"
  | "trace"
  | "benchmark"
  | "quiz"
  | "assessment"
  | "challenge"
  | "exam"
  | "scoreboard";

export type AssistantWorkflowKind = "benchmark" | "run" | "scoreboard";

type ManagedActor = ReturnType<typeof createActor<AnyActorLogic>>;

type WorkflowHandle = {
  id: string;
  send(event: WorkflowEvent): void;
  fail(error: unknown): void;
  snapshot(): ReturnType<ManagedActor["getSnapshot"]>;
};

const learningMachineByKind: Record<LearningWorkflowKind, AnyActorLogic> = {
  read: readModeWorkflowMachine,
  run: runModeWorkflowMachine,
  trace: traceModeWorkflowMachine,
  benchmark: benchmarkModeWorkflowMachine,
  quiz: quizSessionWorkflowMachine,
  assessment: assessmentSessionWorkflowMachine,
  challenge: challengeSessionWorkflowMachine,
  exam: examSessionWorkflowMachine,
  scoreboard: scoreboardSessionWorkflowMachine,
};

const assistantMachineByKind: Record<AssistantWorkflowKind, AnyActorLogic> = {
  benchmark: benchmarkAssistantWorkflowMachine,
  run: runAssistantWorkflowMachine,
  scoreboard: scoreboardAssistantWorkflowMachine,
};

const toErrorReason = (error: unknown): string => {
  return error instanceof Error ? error.message : String(error);
};

const cloneWorkflowContext = (
  context: Record<string, unknown>,
): Record<string, unknown> => {
  try {
    return structuredClone(context);
  } catch {
    return { ...context };
  }
};

const serializeWorkflowState = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.join(".");
  }

  if (value !== null && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => `${key}.${serializeWorkflowState(child)}`)
      .join("|");
  }

  return String(value);
};

const projectWorkflowSnapshot = (actor: ManagedActor): WorkflowProjection => {
  const snapshot = actor.getSnapshot();
  return {
    state: serializeWorkflowState(snapshot.value),
    context: cloneWorkflowContext(
      (snapshot.context ?? {}) as Record<string, unknown>,
    ),
  };
};

export class AppWorkflowCoordinator {
  private startupActor: ManagedActor;
  private rootNavigationActor: ManagedActor;
  private activeLearningStack: Array<{
    id: string;
    kind: LearningWorkflowKind;
    actor: ManagedActor;
  }> = [];
  private activeAssistant:
    | {
        id: string;
        kind: AssistantWorkflowKind;
        actor: ManagedActor;
      }
    | undefined;
  private nextId = 0;

  constructor() {
    this.startupActor = createActor(startupWorkflowMachine);
    this.rootNavigationActor = createActor(rootNavigationWorkflowMachine);
    this.startupActor.start();
    this.rootNavigationActor.start();
    this.syncShellWorkflowSnapshots();
  }

  resetShellWorkflows(): void {
    this.startupActor.stop();
    this.rootNavigationActor.stop();
    this.startupActor = createActor(startupWorkflowMachine);
    this.rootNavigationActor = createActor(rootNavigationWorkflowMachine);
    this.startupActor.start();
    this.rootNavigationActor.start();
    this.syncShellWorkflowSnapshots();
  }

  sendStartup(event: WorkflowEvent): void {
    this.startupActor.send(event as never);
    this.syncStartupWorkflowSnapshot();
  }

  sendRootNavigation(event: WorkflowEvent): void {
    this.rootNavigationActor.send(event as never);
    this.syncRootNavigationWorkflowSnapshot();
  }

  sendActiveLearningEvent(event: WorkflowEvent): void {
    const activeLearning =
      this.activeLearningStack[this.activeLearningStack.length - 1];
    activeLearning?.actor.send(event as never);
    this.syncActiveLearningWorkflowSnapshots();
  }

  async runLearningWorkflow<T>(
    kind: LearningWorkflowKind,
    title: string,
    run: (workflow: WorkflowHandle) => Promise<T>,
  ): Promise<T> {
    const actor = createActor(learningMachineByKind[kind]);
    const id = `learning-${kind}-${this.nextId++}`;
    actor.start();
    actor.send({ type: "START", title } as never);
    this.activeLearningStack.push({ id, kind, actor });
    this.syncActiveLearningWorkflowSnapshots();

    const workflow: WorkflowHandle = {
      id,
      send: (event) => {
        actor.send(event as never);
        this.syncActiveLearningWorkflowSnapshots();
      },
      fail: (error) => {
        actor.send({ type: "FAIL", reason: toErrorReason(error) } as never);
        this.syncActiveLearningWorkflowSnapshots();
      },
      snapshot: () => actor.getSnapshot(),
    };

    try {
      return await run(workflow);
    } catch (error) {
      workflow.fail(error);
      throw error;
    } finally {
      const activeLearningIndex = this.activeLearningStack.findIndex(
        (entry) => entry.id === id,
      );
      if (activeLearningIndex !== -1) {
        this.activeLearningStack.splice(activeLearningIndex, 1);
      }
      actor.stop();
      this.syncActiveLearningWorkflowSnapshots();
    }
  }

  async runAssistantWorkflow<T>(
    kind: AssistantWorkflowKind,
    run: (workflow: WorkflowHandle) => Promise<T>,
  ): Promise<T> {
    const actor = createActor(assistantMachineByKind[kind]);
    const id = `assistant-${kind}-${this.nextId++}`;
    actor.start();
    actor.send({ type: "START" } as never);
    this.activeAssistant = { id, kind, actor };
    this.syncAssistantWorkflowSnapshot();

    const workflow: WorkflowHandle = {
      id,
      send: (event) => {
        actor.send(event as never);
        this.syncAssistantWorkflowSnapshot();
      },
      fail: (error) => {
        actor.send({ type: "FAIL", reason: toErrorReason(error) } as never);
        this.syncAssistantWorkflowSnapshot();
      },
      snapshot: () => actor.getSnapshot(),
    };

    try {
      return await run(workflow);
    } catch (error) {
      workflow.fail(error);
      throw error;
    } finally {
      actor.stop();
      if (this.activeAssistant?.id === id) {
        this.activeAssistant = undefined;
      }
      this.syncAssistantWorkflowSnapshot();
    }
  }

  getStartupSnapshot() {
    return this.startupActor.getSnapshot();
  }

  getRootNavigationSnapshot() {
    return this.rootNavigationActor.getSnapshot();
  }

  dispose(): void {
    for (const activeLearning of this.activeLearningStack) {
      activeLearning.actor.stop();
    }
    this.activeLearningStack = [];
    this.activeAssistant?.actor.stop();
    this.activeAssistant = undefined;
    this.startupActor.stop();
    this.rootNavigationActor.stop();
    this.syncShellWorkflowSnapshots();
    this.syncActiveLearningWorkflowSnapshots();
    this.syncAssistantWorkflowSnapshot();
  }

  private syncShellWorkflowSnapshots(): void {
    this.syncStartupWorkflowSnapshot();
    this.syncRootNavigationWorkflowSnapshot();
  }

  private syncStartupWorkflowSnapshot(): void {
    getAppStore()?.dispatch(
      workflowsActions.setStartupWorkflow(
        projectWorkflowSnapshot(this.startupActor),
      ),
    );
  }

  private syncRootNavigationWorkflowSnapshot(): void {
    getAppStore()?.dispatch(
      workflowsActions.setRootNavigationWorkflow(
        projectWorkflowSnapshot(this.rootNavigationActor),
      ),
    );
  }

  private syncActiveLearningWorkflowSnapshots(): void {
    const projections: ActiveWorkflowProjection[] =
      this.activeLearningStack.map((entry) => {
        const snapshot = projectWorkflowSnapshot(entry.actor);
        return {
          id: entry.id,
          kind: entry.kind,
          state: snapshot.state,
          context: snapshot.context,
        };
      });

    getAppStore()?.dispatch(
      workflowsActions.replaceActiveLearningWorkflows(projections),
    );
  }

  private syncAssistantWorkflowSnapshot(): void {
    if (this.activeAssistant === undefined) {
      getAppStore()?.dispatch(
        workflowsActions.setActiveAssistantWorkflow(null),
      );
      return;
    }

    const snapshot = projectWorkflowSnapshot(this.activeAssistant.actor);
    getAppStore()?.dispatch(
      workflowsActions.setActiveAssistantWorkflow({
        id: this.activeAssistant.id,
        kind: this.activeAssistant.kind,
        state: snapshot.state,
        context: snapshot.context,
      }),
    );
  }
}

let appWorkflowCoordinator = new AppWorkflowCoordinator();

export const getAppWorkflowCoordinator = (): AppWorkflowCoordinator => {
  return appWorkflowCoordinator;
};

export const resetAppWorkflowCoordinator = (): AppWorkflowCoordinator => {
  appWorkflowCoordinator.dispose();
  appWorkflowCoordinator = new AppWorkflowCoordinator();
  return appWorkflowCoordinator;
};
