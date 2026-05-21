import {
  createAppStore,
  type AppState,
  type AppStore,
} from "@/app/state/store";

let appStore: AppStore | undefined;

export const getAppStore = (): AppStore | undefined => {
  return appStore;
};

export const initAppStore = (preloadedState?: Partial<AppState>): AppStore => {
  if (appStore !== undefined) {
    return appStore;
  }

  appStore = createAppStore(preloadedState);
  return appStore;
};

export const resetAppStore = (preloadedState?: Partial<AppState>): AppStore => {
  appStore = createAppStore(preloadedState);
  return appStore;
};
