import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { lessonReducer } from "@/app/state/lesson/slice";
import { logReducer } from "@/app/state/log/slice";
import { navigationReducer } from "@/app/state/navigation/slice";
import { panelsReducer } from "@/app/state/panels/slice";
import { sessionReducer } from "@/app/state/session/slice";
import { systemReducer } from "@/app/state/system/slice";
import { workflowsReducer } from "@/app/state/workflows/slice";

export const appReducer = combineReducers({
  navigation: navigationReducer,
  lesson: lessonReducer,
  panels: panelsReducer,
  log: logReducer,
  session: sessionReducer,
  system: systemReducer,
  workflows: workflowsReducer,
});

export type AppState = ReturnType<typeof appReducer>;

export const createAppStore = (preloadedState?: Partial<AppState>) => {
  return configureStore({
    reducer: appReducer,
    preloadedState,
  });
};

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore["dispatch"];
