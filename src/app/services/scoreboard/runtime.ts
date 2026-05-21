import {
  createEmptyScoreboardState,
  loadScoreboardState,
  resolveDefaultScoreboardStoragePaths,
  saveScoreboardState,
} from "@/app/services/scoreboard/persistence";
import {
  createEmptyScoreboardSessionSnapshot,
  hasMeaningfulScoreboardProgress,
  normalizeScoreboardSessionSnapshot,
  ScoreboardAggregate,
} from "@/app/services/scoreboard/aggregate";
import {
  type ScoreboardCatalog,
  type ScoreboardOrigin,
  type ScoreboardSessionDescriptor,
  type ScoreboardSessionHandle,
  type ScoreboardSessionRecord,
  type ScoreboardSessionSnapshot,
  type ScoreboardState,
  type ScoreboardStoragePaths,
  type ScoreboardSummary,
} from "@/app/services/scoreboard/types";
import { buildScoreboardSummary } from "@/app/services/scoreboard/presentation";
type ActiveScoreboardSession = {
  descriptor: ScoreboardSessionDescriptor;
  sessionId: string;
  startedAt: string;
  snapshot: ScoreboardSessionSnapshot;
  origin: ScoreboardOrigin;
};

const buildSessionId = (): string => {
  return `score-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
};

export class ScoreboardRuntime {
  private state: ScoreboardState;
  private readonly aggregate: ScoreboardAggregate;
  private readonly paths: ScoreboardStoragePaths;
  private catalog: ScoreboardCatalog;
  private readonly activeSessions = new Map<string, ActiveScoreboardSession>();
  private readonly scopeStack: ScoreboardOrigin[] = [{ kind: "standalone" }];
  private exitHandlersInstalled = false;

  constructor(options: {
    catalog: ScoreboardCatalog;
    paths?: ScoreboardStoragePaths;
    initialState?: ScoreboardState;
  }) {
    this.paths = options.paths ?? resolveDefaultScoreboardStoragePaths();
    this.catalog = options.catalog;
    this.state =
      options.initialState ??
      loadScoreboardState(this.paths) ??
      createEmptyScoreboardState();
    this.aggregate = new ScoreboardAggregate(this.state);
    this.installExitHandlers();
  }

  private installExitHandlers(): void {
    if (this.exitHandlersInstalled) {
      return;
    }

    const flush = () => {
      this.flush();
    };

    process.on("exit", flush);
    process.on("SIGINT", () => {
      flush();
      process.exit(130);
    });
    process.on("SIGTERM", () => {
      flush();
      process.exit(143);
    });

    this.exitHandlersInstalled = true;
  }

  replaceCatalog(catalog: ScoreboardCatalog): void {
    this.catalog = catalog;
  }

  getCatalog(): ScoreboardCatalog {
    return this.catalog;
  }

  getState(): ScoreboardState {
    return this.state;
  }

  getSummary(): ScoreboardSummary {
    return buildScoreboardSummary({
      state: this.state,
      catalog: this.catalog,
    });
  }

  openSession(
    descriptor: ScoreboardSessionDescriptor,
  ): ScoreboardSessionHandle {
    const sessionId = buildSessionId();
    const active: ActiveScoreboardSession = {
      descriptor,
      sessionId,
      startedAt: new Date().toISOString(),
      snapshot: createEmptyScoreboardSessionSnapshot(),
      origin: this.scopeStack[this.scopeStack.length - 1] ?? {
        kind: "standalone",
      },
    };

    this.activeSessions.set(sessionId, active);

    const update = (snapshot: ScoreboardSessionSnapshot): void => {
      const current = this.activeSessions.get(sessionId);

      if (current === undefined) {
        return;
      }

      current.snapshot = normalizeScoreboardSessionSnapshot(snapshot);
    };

    return {
      checkpoint: update,
      complete: (snapshot) => {
        update(snapshot);
        this.commitSession(sessionId, true);
      },
      abandon: (snapshot) => {
        update(snapshot);
        this.commitSession(sessionId, false);
      },
    };
  }

  private commitSession(
    sessionId: string,
    completed: boolean,
  ): ScoreboardSessionRecord | undefined {
    const active = this.activeSessions.get(sessionId);

    if (active === undefined) {
      return undefined;
    }

    this.activeSessions.delete(sessionId);

    if (!completed && !hasMeaningfulScoreboardProgress(active.snapshot)) {
      return undefined;
    }

    const record = this.aggregate.recordSession({
      descriptor: active.descriptor,
      startedAt: active.startedAt,
      endedAt: new Date().toISOString(),
      sessionId: active.sessionId,
      completed,
      origin: active.origin,
      snapshot: active.snapshot,
    });
    this.persist();
    return record;
  }

  withScope<T>(origin: ScoreboardOrigin, run: () => Promise<T>): Promise<T> {
    this.scopeStack.push(origin);

    return run().finally(() => {
      this.scopeStack.pop();
    });
  }

  flush(): void {
    for (const [sessionId, active] of this.activeSessions.entries()) {
      if (!hasMeaningfulScoreboardProgress(active.snapshot)) {
        this.activeSessions.delete(sessionId);
        continue;
      }

      this.aggregate.recordSession({
        descriptor: active.descriptor,
        startedAt: active.startedAt,
        endedAt: new Date().toISOString(),
        sessionId: active.sessionId,
        completed: false,
        origin: active.origin,
        snapshot: active.snapshot,
      });
      this.activeSessions.delete(sessionId);
    }

    this.persist();
  }

  private persist(): void {
    saveScoreboardState(this.state, this.paths);
  }
}

let scoreboardRuntime: ScoreboardRuntime | undefined;

export const initScoreboardRuntime = (options: {
  catalog: ScoreboardCatalog;
  paths?: ScoreboardStoragePaths;
}): ScoreboardRuntime => {
  if (scoreboardRuntime !== undefined) {
    scoreboardRuntime.replaceCatalog(options.catalog);
    return scoreboardRuntime;
  }

  scoreboardRuntime = new ScoreboardRuntime({
    catalog: options.catalog,
    paths: options.paths,
  });
  return scoreboardRuntime;
};

export const getScoreboardRuntime = (): ScoreboardRuntime | undefined => {
  return scoreboardRuntime;
};

export const closeScoreboardRuntime = (): void => {
  scoreboardRuntime?.flush();
  scoreboardRuntime = undefined;
};

export const openScoreboardSession = (
  descriptor: ScoreboardSessionDescriptor,
): ScoreboardSessionHandle | undefined => {
  return scoreboardRuntime?.openSession(descriptor);
};

export const withScoreboardScope = async <T>(
  origin: ScoreboardOrigin,
  run: () => Promise<T>,
): Promise<T> => {
  if (scoreboardRuntime === undefined) {
    return run();
  }

  return scoreboardRuntime.withScope(origin, run);
};
