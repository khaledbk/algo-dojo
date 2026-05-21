import { createInkDashboard } from "@/app/dashboard/ink/runtime";
import type { AppDashboard } from "@/app/dashboard/types";
import { supportsRawTerminal } from "@/app/shell/runtime";

export type {
  AppDashboard,
  DashboardAuxiliaryPanel,
  DashboardPromptOptions,
} from "@/app/dashboard/types";

let dashboardInstance: AppDashboard | undefined;

export const getAppDashboard = (): AppDashboard | undefined => {
  return dashboardInstance;
};

export const initAppDashboard = (): AppDashboard => {
  if (dashboardInstance !== undefined) {
    return dashboardInstance;
  }

  if (!supportsRawTerminal()) {
    throw new Error("Algorythmics requires an interactive terminal.");
  }

  dashboardInstance = createInkDashboard({
    clearDashboardInstance: () => {
      dashboardInstance = undefined;
    },
  });

  return dashboardInstance;
};

export const destroyAppDashboard = (error?: unknown): void => {
  if (dashboardInstance === undefined) {
    return;
  }

  dashboardInstance.destroy();

  if (error !== undefined) {
    dashboardInstance = undefined;
  }
};
