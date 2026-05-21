import {
  flattenBody,
  formatDashboardLine,
} from "@/app/dashboard/shared/formatting";
import type { DashboardLessonRenderer } from "@/app/dashboard/types";

export const prepareLessonLines = (
  body: string | string[],
  renderer: DashboardLessonRenderer,
): string[] => {
  const lines = flattenBody(body).split("\n");

  if (renderer === "code") {
    return lines;
  }

  return lines.map(formatDashboardLine);
};
