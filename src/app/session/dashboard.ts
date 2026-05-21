import { getAppDashboard } from "@/app/appDashboard";

const sessionDashboardEventHistory = new Map<string, string[]>();

const arraysMatch = (left: string[], right: string[]): boolean => {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
};

const findNewEvents = (previous: string[], current: string[]): string[] => {
  const maxOverlap = Math.min(previous.length, current.length);

  for (let overlap = maxOverlap; overlap >= 0; overlap -= 1) {
    const previousTail = previous.slice(previous.length - overlap);
    const currentHead = current.slice(0, overlap);

    if (arraysMatch(previousTail, currentHead)) {
      return current.slice(overlap);
    }
  }

  return current;
};

export type SessionDashboardSnapshot = {
  title: string;
  stageLabel: string;
  currentStep: number;
  totalSteps: number;
  score: number;
  totalPossibleScore: number;
  passingScore: number;
  progressPercent: number;
  primaryMetricLabel: string;
  primaryMetricPercent: number;
  scoreHistory: number[];
  qualityHistory: number[];
  outcomeTitles: string[];
  outcomeData: number[];
  summaryRows: string[][];
  recentEvents: string[];
};

const lastValue = (values: number[]): number => {
  return values.length === 0 ? 0 : values[values.length - 1];
};

export const showSessionDashboard = async (
  snapshot: SessionDashboardSnapshot,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _pauseMs: number = 0,
): Promise<void> => {
  const dashboard = getAppDashboard();
  if (dashboard === undefined || !dashboard.available) {
    return;
  }

  const outcomeRow = snapshot.outcomeTitles
    .map((title, index) => `${title}: ${snapshot.outcomeData[index] ?? 0}`)
    .join("  |  ");

  const additionalRows: Array<[string, string]> = snapshot.summaryRows.map(
    (row) => {
      const key = row[0] ?? "";
      const value = row[1] ?? "";
      return [key, value];
    },
  );

  dashboard.setSideMetrics({
    title: snapshot.title,
    stageLabel: snapshot.stageLabel,
    progressPercent: Math.max(
      0,
      Math.min(100, Math.round(snapshot.progressPercent)),
    ),
    primaryMetricLabel: snapshot.primaryMetricLabel,
    primaryMetricPercent: Math.max(
      0,
      Math.min(100, Math.round(snapshot.primaryMetricPercent)),
    ),
    rows: [
      ["Step", `${snapshot.currentStep} / ${snapshot.totalSteps}`],
      ["Score", `${snapshot.score} / ${snapshot.totalPossibleScore}`],
      ["Pass", String(snapshot.passingScore)],
      ["Trend", `last ${lastValue(snapshot.scoreHistory)} pts`],
      ["Outcomes", outcomeRow],
      ...additionalRows,
    ],
  });

  const previousEvents = sessionDashboardEventHistory.get(snapshot.title) ?? [];
  const nextEvents = findNewEvents(previousEvents, snapshot.recentEvents);
  sessionDashboardEventHistory.set(snapshot.title, [...snapshot.recentEvents]);

  for (const event of nextEvents) {
    dashboard.log(event);
  }
};
