import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  ConfirmActionRequest,
  SessionState,
} from "@/app/state/session/types";
import type {
  AppChartState,
  AppInteractionState,
} from "@/app/state/session/types";
import type {
  DashboardBenchmarkChart,
  DashboardComparisonChart,
} from "@/app/dashboard/types";
import type { DemoChartPreview } from "@/app/types/demo";

const initialState: SessionState = {
  active: false,
  title: undefined,
  preview: undefined,
  chart: null,
  interaction: null,
  confirm: null,
};

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    beginSession(
      state,
      action: PayloadAction<{
        title: string;
        preview?: DemoChartPreview;
      }>,
    ) {
      state.active = true;
      state.title = action.payload.title;
      state.preview = action.payload.preview;
    },
    endSession(state) {
      state.active = false;
      state.title = undefined;
      state.preview = undefined;
      state.chart = null;
    },
    setInteraction(state, action: PayloadAction<AppInteractionState>) {
      state.interaction = action.payload;
    },
    clearInteraction(state) {
      state.interaction = null;
    },
    replacePromptValue(state, action: PayloadAction<string>) {
      if (state.interaction?.kind !== "prompt") {
        return;
      }

      state.interaction.value = action.payload;
    },
    appendPromptValue(state, action: PayloadAction<string>) {
      if (state.interaction?.kind !== "prompt") {
        return;
      }

      state.interaction.value += action.payload;
    },
    trimPromptValue(state) {
      if (state.interaction?.kind !== "prompt") {
        return;
      }

      state.interaction.value = state.interaction.value.slice(0, -1);
    },
    markPromptSubmitted(
      state,
      action: PayloadAction<{ clearValue?: boolean }>,
    ) {
      if (state.interaction?.kind !== "prompt") {
        return;
      }

      if (action.payload.clearValue === true) {
        state.interaction.value = "";
      }

      state.interaction.submitted = true;
    },
    moveMenuSelection(state, action: PayloadAction<number>) {
      if (state.interaction?.kind !== "menu") {
        return;
      }

      const itemCount = state.interaction.items.length;
      if (itemCount === 0) {
        return;
      }

      state.interaction.selectedIndex =
        (state.interaction.selectedIndex + action.payload + itemCount) %
        itemCount;
    },
    setMenuSelection(state, action: PayloadAction<number>) {
      if (state.interaction?.kind !== "menu") {
        return;
      }

      state.interaction.selectedIndex = Math.max(
        0,
        Math.min(action.payload, state.interaction.items.length - 1),
      );
    },
    markMenuResolving(state) {
      if (state.interaction?.kind !== "menu") {
        return;
      }

      state.interaction.resolving = true;
    },
    setConfirm(state, action: PayloadAction<ConfirmActionRequest | null>) {
      if (action.payload === null) {
        state.confirm = null;
        return;
      }

      state.confirm = {
        requestId: action.payload.requestId,
        message: action.payload.message,
        confirmLabel: action.payload.confirmLabel ?? "Yes",
        cancelLabel: action.payload.cancelLabel ?? "No",
        selectedIndex: 0,
      };
    },
    moveConfirmSelection(state, action: PayloadAction<"previous" | "next">) {
      if (state.confirm === null) {
        return;
      }

      state.confirm.selectedIndex = action.payload === "previous" ? 0 : 1;
    },
    showBenchmarkChart(state, action: PayloadAction<DashboardBenchmarkChart>) {
      state.chart = {
        kind: "benchmark",
        chart: action.payload,
        tableOffset: 0,
      };
    },
    showComparisonChart(
      state,
      action: PayloadAction<DashboardComparisonChart>,
    ) {
      state.chart = {
        kind: "comparison",
        chart: action.payload,
        tableOffset: 0,
      };
    },
    setChartState(state, action: PayloadAction<AppChartState>) {
      state.chart = action.payload;
    },
    incrementChartTableOffset(
      state,
      action: PayloadAction<{ delta: number; maxOffset: number }>,
    ) {
      if (state.chart === null) {
        return;
      }

      const safeMaxOffset = Math.max(0, action.payload.maxOffset);
      state.chart.tableOffset = Math.max(
        0,
        Math.min(state.chart.tableOffset + action.payload.delta, safeMaxOffset),
      );
    },
  },
});

export const sessionReducer = sessionSlice.reducer;
export const sessionActions = sessionSlice.actions;
