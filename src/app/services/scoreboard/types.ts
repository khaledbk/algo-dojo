export const SCOREBOARD_MODE = {
  quiz: "quiz",
  assessment: "assessment",
  challenge: "challenge",
  exam: "exam",
} as const;

export type ScoreboardMode =
  (typeof SCOREBOARD_MODE)[keyof typeof SCOREBOARD_MODE];

export const SCOREBOARD_MODE_LABEL: Record<ScoreboardMode, string> = {
  quiz: "Quiz",
  assessment: "Assessment",
  challenge: "Challenges",
  exam: "Exams",
};

export type ScoreboardOrigin =
  | { kind: "standalone" }
  | {
      kind: "exam";
      itemId: string;
      label: string;
    };

export type ScoreboardDetailEntry = {
  id: string;
  label: string;
  status: string;
  earnedScore: number;
  possibleScore: number;
  completed: boolean;
  note?: string;
  contextRef?: string;
};

export type ScoreboardDetailSection = {
  id: string;
  label: string;
  entries: ScoreboardDetailEntry[];
};

export type ScoreboardSessionRecord = {
  sessionId: string;
  startedAt: string;
  endedAt: string;
  completed: boolean;
  completionPercent: number;
  normalizedScore: number;
  earnedScore: number;
  possibleScore: number;
  passed: boolean | null;
  origin: ScoreboardOrigin;
  detailSections: ScoreboardDetailSection[];
};

export type ScoreboardEntryLedger = {
  itemId: string;
  label: string;
  topicLabel: string;
  sessions: ScoreboardSessionRecord[];
  allTimeHigh: number;
  lastTimeHigh: number;
};

export type ScoreboardModeLedger = {
  allTimeHigh: number;
  lastTimeHigh: number;
  entries: Record<string, ScoreboardEntryLedger>;
};

export type ScoreboardState = {
  version: 1;
  profileId: string;
  updatedAt: string;
  modes: Record<ScoreboardMode, ScoreboardModeLedger>;
};

export type ScoreboardCatalogItem = {
  mode: ScoreboardMode;
  itemId: string;
  label: string;
  topicLabel: string;
  unitLabel: string;
  unitCount: number;
  details?: string;
};

export type ScoreboardCatalog = {
  modes: Record<
    ScoreboardMode,
    {
      label: string;
      items: ScoreboardCatalogItem[];
    }
  >;
};

export type ScoreboardSessionDescriptor = {
  mode: ScoreboardMode;
  itemId: string;
  label: string;
  topicLabel: string;
};

export type ScoreboardSessionSnapshot = {
  earnedScore: number;
  possibleScore: number;
  completionPercent: number;
  passed: boolean | null;
  detailSections: ScoreboardDetailSection[];
};

export type ScoreboardSessionHandle = {
  checkpoint: (snapshot: ScoreboardSessionSnapshot) => void;
  complete: (snapshot: ScoreboardSessionSnapshot) => void;
  abandon: (snapshot: ScoreboardSessionSnapshot) => void;
};

export type ScoreboardTopicSummary = {
  topicLabel: string;
  totalItems: number;
  completedItems: number;
  completionPercent: number;
};

export type ScoreboardItemSummary = {
  mode: ScoreboardMode;
  itemId: string;
  label: string;
  topicLabel: string;
  unitLabel: string;
  unitCount: number;
  details?: string;
  sessions: ScoreboardSessionRecord[];
  totalRuns: number;
  completedRuns: number;
  partialRuns: number;
  allTimeHigh: number;
  lastTimeHigh: number;
  latestRun?: ScoreboardSessionRecord;
  latestCompletedRun?: ScoreboardSessionRecord;
  modeCompletionPercent: number;
  topicCompletionPercent: number;
};

export type ScoreboardModeSummary = {
  mode: ScoreboardMode;
  label: string;
  totalItems: number;
  completedItems: number;
  completionPercent: number;
  allTimeHigh: number;
  lastTimeHigh: number;
  items: ScoreboardItemSummary[];
  topics: ScoreboardTopicSummary[];
};

export type ScoreboardSummary = {
  modes: Record<ScoreboardMode, ScoreboardModeSummary>;
};

export type ScoreboardStoragePaths = {
  dataDirectory: string;
  payloadFile: string;
  keyFile: string;
};
