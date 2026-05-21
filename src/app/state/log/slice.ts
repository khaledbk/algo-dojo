import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type LogState = {
  lines: string[];
  scroll: number;
};

const initialState: LogState = {
  lines: [],
  scroll: 0,
};

const logSlice = createSlice({
  name: "log",
  initialState,
  reducers: {
    replaceLogLines(state, action: PayloadAction<string[]>) {
      state.lines = action.payload;
      state.scroll = 0;
    },
    appendLogLine(state, action: PayloadAction<string>) {
      state.lines.push(action.payload);
      state.scroll = 0;
    },
    appendLogLines(state, action: PayloadAction<string[]>) {
      state.lines.push(...action.payload);
      state.scroll = 0;
    },
    clearLog(state) {
      state.lines = [];
      state.scroll = 0;
    },
    setLogScroll(state, action: PayloadAction<number>) {
      state.scroll = Math.max(0, action.payload);
    },
    incrementLogScroll(state, action: PayloadAction<number>) {
      state.scroll = Math.max(0, state.scroll + action.payload);
    },
  },
});

export const logReducer = logSlice.reducer;
export const logActions = logSlice.actions;
