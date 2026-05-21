export const ACTIVITY_LOG_SECTION_COLORS = [
  "cyan",
  "green",
  "yellow",
  "magenta",
  "blue",
  "red",
] as const;

export type ActivityLogSectionColor =
  (typeof ACTIVITY_LOG_SECTION_COLORS)[number];

export const pickNextActivityLogSectionColor = (
  previous: ActivityLogSectionColor | undefined,
  random: () => number = Math.random,
): ActivityLogSectionColor => {
  const candidates = ACTIVITY_LOG_SECTION_COLORS.filter((color) => {
    return color !== previous;
  });

  const palette =
    candidates.length > 0 ? candidates : ACTIVITY_LOG_SECTION_COLORS;
  const index = Math.floor(random() * palette.length);

  return palette[index] ?? ACTIVITY_LOG_SECTION_COLORS[0];
};
