import { Box, Text, useWindowSize } from "ink";
import { useSyncExternalStore } from "react";
import { useDashboardInput } from "@/app/dashboard/ink/input/useDashboardInput";
import { renderDashboard } from "@/app/dashboard/ink/render";
import { DashboardStore } from "@/app/dashboard/ink/store";

export { renderDashboard } from "@/app/dashboard/ink/render";
export {
  getMenuDetailsView,
  resolveNextScrollOffset,
} from "@/app/dashboard/ink/view-model";

export const DashboardApp = (props: { store: DashboardStore }) => {
  const state = useSyncExternalStore(
    (listener) => props.store.subscribe(listener),
    () => props.store.getState(),
  );
  const { rows, columns } = useWindowSize();

  useDashboardInput({
    store: props.store,
    rows,
    columns,
  });

  return (
    <Box>
      <Text>{renderDashboard(state, columns, rows)}</Text>
    </Box>
  );
};
