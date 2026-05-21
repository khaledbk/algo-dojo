import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { DASHBOARD_BREADCRUMB_ROOT } from "@/app/constants/dashboard";
import type { DashboardMode } from "@/app/dashboard/shared/runtimeTypes";
import type { LearningMode } from "@/app/types/topic";

export type AppBaseMode = Exclude<DashboardMode, "prompt" | "confirm">;

export type NavigationState = {
  baseMode: AppBaseMode;
  breadcrumb: string[];
  activeLearningMode: LearningMode | undefined;
};

const initialState: NavigationState = {
  baseMode: "lesson",
  breadcrumb: [DASHBOARD_BREADCRUMB_ROOT],
  activeLearningMode: undefined,
};

const normalizeBreadcrumb = (parts: string[]): string[] => {
  return parts.length > 0 ? parts : [DASHBOARD_BREADCRUMB_ROOT];
};

const navigationSlice = createSlice({
  name: "navigation",
  initialState,
  reducers: {
    setBaseMode(state, action: PayloadAction<AppBaseMode>) {
      state.baseMode = action.payload;
    },
    setBreadcrumb(state, action: PayloadAction<string[]>) {
      state.breadcrumb = normalizeBreadcrumb(action.payload);
    },
    setActiveLearningMode(
      state,
      action: PayloadAction<LearningMode | undefined>,
    ) {
      state.activeLearningMode = action.payload;
    },
  },
});

export const navigationReducer = navigationSlice.reducer;
export const navigationActions = navigationSlice.actions;
