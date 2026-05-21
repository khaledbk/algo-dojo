import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { DashboardLessonRenderer } from "@/app/dashboard/types";

export type LessonSection = {
  id: string;
  lines: string[];
};

export type LessonState = {
  title: string;
  renderer: DashboardLessonRenderer;
  baseLines: string[];
  sections: LessonSection[];
  scroll: number;
  mirrorConsoleToLesson: boolean;
};

const initialState: LessonState = {
  title: "Transcript",
  renderer: "prose",
  baseLines: [],
  sections: [],
  scroll: 0,
  mirrorConsoleToLesson: false,
};

const lessonSlice = createSlice({
  name: "lesson",
  initialState,
  reducers: {
    showLesson(
      state,
      action: PayloadAction<{
        title: string;
        lines: string[];
        renderer: DashboardLessonRenderer;
        mirrorConsoleToLesson: boolean;
      }>,
    ) {
      state.title = action.payload.title;
      state.renderer = action.payload.renderer;
      state.baseLines = action.payload.lines;
      state.sections = [];
      state.scroll = 0;
      state.mirrorConsoleToLesson = action.payload.mirrorConsoleToLesson;
    },
    setLessonBaseLines(state, action: PayloadAction<string[]>) {
      state.baseLines = action.payload;
    },
    appendLessonLines(state, action: PayloadAction<string[]>) {
      state.baseLines.push(...action.payload);
    },
    upsertLessonSection(state, action: PayloadAction<LessonSection>) {
      const existing = state.sections.findIndex(
        (section) => section.id === action.payload.id,
      );

      if (existing >= 0) {
        state.sections[existing] = action.payload;
        return;
      }

      state.sections.push(action.payload);
    },
    removeLessonSection(state, action: PayloadAction<string>) {
      state.sections = state.sections.filter(
        (section) => section.id !== action.payload,
      );
    },
    clearLessonSections(state) {
      state.sections = [];
    },
    setLessonScroll(state, action: PayloadAction<number>) {
      state.scroll = Math.max(0, action.payload);
    },
    incrementLessonScroll(state, action: PayloadAction<number>) {
      state.scroll = Math.max(0, state.scroll + action.payload);
    },
    setMirrorConsoleToLesson(state, action: PayloadAction<boolean>) {
      state.mirrorConsoleToLesson = action.payload;
    },
  },
});

export const lessonReducer = lessonSlice.reducer;
export const lessonActions = lessonSlice.actions;
