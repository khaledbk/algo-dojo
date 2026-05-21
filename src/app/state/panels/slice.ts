import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  DashboardAuxiliaryPanel,
  DashboardSideMetrics,
} from "@/app/dashboard/types";

export type PanelsState = {
  menuDetailsScroll: number;
  sidePaneScroll: number;
  sideMetrics: DashboardSideMetrics | null;
  auxiliaryPanel: DashboardAuxiliaryPanel | null;
};

const initialState: PanelsState = {
  menuDetailsScroll: 0,
  sidePaneScroll: 0,
  sideMetrics: null,
  auxiliaryPanel: null,
};

const panelsSlice = createSlice({
  name: "panels",
  initialState,
  reducers: {
    setMenuDetailsScroll(state, action: PayloadAction<number>) {
      state.menuDetailsScroll = Math.max(0, action.payload);
    },
    incrementMenuDetailsScroll(state, action: PayloadAction<number>) {
      state.menuDetailsScroll = Math.max(
        0,
        state.menuDetailsScroll + action.payload,
      );
    },
    setSidePaneScroll(state, action: PayloadAction<number>) {
      state.sidePaneScroll = Math.max(0, action.payload);
    },
    incrementSidePaneScroll(state, action: PayloadAction<number>) {
      state.sidePaneScroll = Math.max(0, state.sidePaneScroll + action.payload);
    },
    resetPaneScrolls(state) {
      state.menuDetailsScroll = 0;
      state.sidePaneScroll = 0;
    },
    setSideMetrics(state, action: PayloadAction<DashboardSideMetrics | null>) {
      state.sideMetrics = action.payload;
    },
    setAuxiliaryPanel(
      state,
      action: PayloadAction<DashboardAuxiliaryPanel | null>,
    ) {
      state.auxiliaryPanel = action.payload;
    },
  },
});

export const panelsReducer = panelsSlice.reducer;
export const panelsActions = panelsSlice.actions;
