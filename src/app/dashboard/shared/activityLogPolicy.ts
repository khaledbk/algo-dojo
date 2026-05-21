import type { DashboardMode } from "@/app/dashboard/shared/runtimeTypes";
import { LEARNING_MODE, type LearningMode } from "@/app/types/topic";

const ACTIVITY_LOG_VISIBLE_LEARNING_MODES = new Set<LearningMode>([
  LEARNING_MODE.quiz,
  LEARNING_MODE.assessment,
  LEARNING_MODE.challenge,
  LEARNING_MODE.exam,
]);

export const shouldKeepDashboardActivityLogVisible = (
  learningMode: LearningMode | undefined,
): boolean => {
  if (learningMode === undefined) {
    return true;
  }

  return ACTIVITY_LOG_VISIBLE_LEARNING_MODES.has(learningMode);
};

export const shouldShowDashboardActivityLog = (options: {
  activeMode: DashboardMode;
  activeLearningMode: LearningMode | undefined;
}): boolean => {
  if (options.activeMode === "chart" || options.activeMode === "confirm") {
    return false;
  }

  return shouldKeepDashboardActivityLogVisible(options.activeLearningMode);
};
