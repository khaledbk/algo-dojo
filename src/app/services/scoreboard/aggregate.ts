import {
  type ScoreboardDetailSection,
  type ScoreboardEntryLedger,
  type ScoreboardOrigin,
  type ScoreboardSessionDescriptor,
  type ScoreboardSessionRecord,
  type ScoreboardSessionSnapshot,
  type ScoreboardState,
} from "@/app/services/scoreboard/types";

const clampPercent = (value: number): number => {
  return Math.max(0, Math.min(100, Math.round(value)));
};

const cloneSections = (
  sections: ScoreboardDetailSection[],
): ScoreboardDetailSection[] => {
  return sections.map((section) => {
    return {
      ...section,
      entries: section.entries.map((entry) => ({ ...entry })),
    };
  });
};

const normalizeScore = (earnedScore: number, possibleScore: number): number => {
  if (possibleScore <= 0) {
    return 0;
  }

  return clampPercent((earnedScore / possibleScore) * 100);
};

export const createEmptyScoreboardSessionSnapshot =
  (): ScoreboardSessionSnapshot => {
    return {
      earnedScore: 0,
      possibleScore: 0,
      completionPercent: 0,
      passed: null,
      detailSections: [],
    };
  };

export const normalizeScoreboardSessionSnapshot = (
  snapshot: ScoreboardSessionSnapshot,
): ScoreboardSessionSnapshot => {
  return {
    earnedScore: Math.max(0, Math.round(snapshot.earnedScore)),
    possibleScore: Math.max(0, Math.round(snapshot.possibleScore)),
    completionPercent: clampPercent(snapshot.completionPercent),
    passed: snapshot.passed,
    detailSections: cloneSections(snapshot.detailSections),
  };
};

export const hasMeaningfulScoreboardProgress = (
  snapshot: ScoreboardSessionSnapshot,
): boolean => {
  return (
    snapshot.earnedScore > 0 ||
    snapshot.possibleScore > 0 ||
    snapshot.completionPercent > 0 ||
    snapshot.detailSections.some((section) => section.entries.length > 0)
  );
};

type RecordScoreboardSessionOptions = {
  descriptor: ScoreboardSessionDescriptor;
  startedAt: string;
  endedAt: string;
  sessionId: string;
  completed: boolean;
  origin: ScoreboardOrigin;
  snapshot: ScoreboardSessionSnapshot;
};

export class ScoreboardAggregate {
  constructor(private readonly state: ScoreboardState) {}

  getState(): ScoreboardState {
    return this.state;
  }

  recordSession(
    options: RecordScoreboardSessionOptions,
  ): ScoreboardSessionRecord {
    const entry = this.ensureEntry(options.descriptor);
    entry.label = options.descriptor.label;
    entry.topicLabel = options.descriptor.topicLabel;

    const snapshot = normalizeScoreboardSessionSnapshot(options.snapshot);
    const normalizedScore = normalizeScore(
      snapshot.earnedScore,
      snapshot.possibleScore,
    );
    const record: ScoreboardSessionRecord = {
      sessionId: options.sessionId,
      startedAt: options.startedAt,
      endedAt: options.endedAt,
      completed: options.completed,
      completionPercent: snapshot.completionPercent,
      normalizedScore,
      earnedScore: snapshot.earnedScore,
      possibleScore: snapshot.possibleScore,
      passed: snapshot.passed,
      origin: options.origin,
      detailSections: snapshot.detailSections,
    };

    entry.sessions.push(record);

    if (record.completed) {
      entry.lastTimeHigh = record.normalizedScore;
      entry.allTimeHigh = Math.max(entry.allTimeHigh, record.normalizedScore);

      const modeLedger = this.state.modes[options.descriptor.mode];
      modeLedger.lastTimeHigh = record.normalizedScore;
      modeLedger.allTimeHigh = Math.max(
        modeLedger.allTimeHigh,
        record.normalizedScore,
      );
    }

    this.state.updatedAt = options.endedAt;
    return record;
  }

  private ensureEntry(
    descriptor: ScoreboardSessionDescriptor,
  ): ScoreboardEntryLedger {
    const modeLedger = this.state.modes[descriptor.mode];
    const existing = modeLedger.entries[descriptor.itemId];

    if (existing !== undefined) {
      return existing;
    }

    const next: ScoreboardEntryLedger = {
      itemId: descriptor.itemId,
      label: descriptor.label,
      topicLabel: descriptor.topicLabel,
      sessions: [],
      allTimeHigh: 0,
      lastTimeHigh: 0,
    };

    modeLedger.entries[descriptor.itemId] = next;
    return next;
  }
}
