import type { DashboardMode } from "@/app/dashboard/shared/runtimeTypes";
import { visibleWidth } from "@/app/ink/text";
import type { DashboardState, PromptState } from "@/app/dashboard/ink/types";

export const resolveNextScrollOffset = (
  currentScroll: number,
  maxScroll: number,
  delta: number,
): number => {
  const normalizedScroll = Math.min(Math.max(0, currentScroll), maxScroll);
  return Math.max(0, Math.min(maxScroll, normalizedScroll + delta));
};

export const resolveActiveMode = (state: DashboardState): DashboardMode => {
  if (state.confirm !== null) {
    return "confirm";
  }

  if (state.interaction?.kind === "prompt") {
    return "prompt";
  }

  return state.baseMode;
};

export const resolveSidePanePrompt = (
  state: DashboardState,
): PromptState | null => {
  return state.interaction?.kind === "prompt" &&
    state.interaction.options?.promptStyle === "assistant" &&
    state.interaction.options?.promptPane === "side"
    ? state.interaction
    : null;
};

export const buildRightAlignedFrameTitle = (options: {
  left: string;
  width: number;
  right?: string;
}): string => {
  const available = Math.max(0, options.width - 4);
  let left = options.left.trim();
  const right = options.right?.trim() ?? "";

  if (right.length === 0 || available <= 0) {
    return left;
  }

  if (visibleWidth(right) >= available) {
    return right.slice(0, available);
  }

  const maxLeftWidth = Math.max(0, available - visibleWidth(right) - 1);
  if (visibleWidth(left) > maxLeftWidth) {
    left = left.slice(0, maxLeftWidth);
  }

  const gapWidth = Math.max(
    1,
    available - visibleWidth(left) - visibleWidth(right),
  );
  return `${left}${" ".repeat(gapWidth)}${right}`;
};
