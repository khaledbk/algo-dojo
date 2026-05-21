import type { LessonState } from "@/app/state/lesson/slice";
import type { AppState } from "@/app/state/store";

export const renderLessonLines = (state: LessonState): string[] => {
  return [
    ...state.baseLines,
    ...state.sections.flatMap((section) => section.lines),
  ];
};

export const selectLessonState = (state: AppState): LessonState => state.lesson;

export const selectRenderedLessonLines = (state: AppState): string[] => {
  return renderLessonLines(state.lesson);
};
