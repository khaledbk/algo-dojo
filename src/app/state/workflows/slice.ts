import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type WorkflowProjection = {
  context: Record<string, unknown>;
  state: string;
};

export type ActiveWorkflowProjection = WorkflowProjection & {
  id: string;
  kind: string;
};

export type WorkflowsState = {
  startup: WorkflowProjection;
  rootNavigation: WorkflowProjection;
  activeLearning: ActiveWorkflowProjection[];
  activeAssistant: ActiveWorkflowProjection | null;
};

const initialProjection = (state: string): WorkflowProjection => {
  return {
    state,
    context: {},
  };
};

const initialState: WorkflowsState = {
  startup: initialProjection("booting"),
  rootNavigation: initialProjection("booting"),
  activeLearning: [],
  activeAssistant: null,
};

const workflowsSlice = createSlice({
  name: "workflows",
  initialState,
  reducers: {
    setStartupWorkflow(state, action: PayloadAction<WorkflowProjection>) {
      state.startup = action.payload;
    },
    setRootNavigationWorkflow(
      state,
      action: PayloadAction<WorkflowProjection>,
    ) {
      state.rootNavigation = action.payload;
    },
    replaceActiveLearningWorkflows(
      state,
      action: PayloadAction<ActiveWorkflowProjection[]>,
    ) {
      state.activeLearning = action.payload;
    },
    setActiveAssistantWorkflow(
      state,
      action: PayloadAction<ActiveWorkflowProjection | null>,
    ) {
      state.activeAssistant = action.payload;
    },
    resetWorkflows(state) {
      state.startup = initialProjection("booting");
      state.rootNavigation = initialProjection("booting");
      state.activeLearning = [];
      state.activeAssistant = null;
    },
  },
});

export const workflowsReducer = workflowsSlice.reducer;
export const workflowsActions = workflowsSlice.actions;
