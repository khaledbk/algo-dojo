import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { DashboardSystemSnapshot } from "@/app/services/system/monitor";
import { createDefaultSystemSnapshot } from "@/app/state/system/defaultSnapshot";

export type SystemState = {
  snapshot: DashboardSystemSnapshot;
};

const initialState: SystemState = {
  snapshot: createDefaultSystemSnapshot(),
};

const systemSlice = createSlice({
  name: "system",
  initialState,
  reducers: {
    setSystemSnapshot(state, action: PayloadAction<DashboardSystemSnapshot>) {
      state.snapshot = action.payload;
    },
  },
});

export const systemReducer = systemSlice.reducer;
export const systemActions = systemSlice.actions;
