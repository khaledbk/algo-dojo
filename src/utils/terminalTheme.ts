import { terminalPalette } from "@/utils/terminalPalette";

export type TextStyler = (value: string) => string;

const palette = terminalPalette.chalk;

export const theme = {
  bannerBorder: palette.bannerBorder,
  bannerTitle: palette.bannerTitle,
  bannerSubtitle: palette.bannerSubtitle,
  section: palette.section,
  titleBorder: palette.titleBorder,
  titleText: palette.titleText,
  description: palette.description,
  label: palette.label,
  value: palette.value,
  prompt: palette.prompt,
  menuIndex: palette.menuIndex,
  menuLabel: palette.menuLabel,
  success: palette.success,
  warning: palette.warning,
  error: palette.error,
  noteBullet: palette.noteBullet,
  noteText: palette.noteText,
  subdued: palette.subdued,
  tableHeader: palette.tableHeader,
  tableDivider: palette.tableDivider,
  graphAxis: palette.graphAxis,
  graphMeasured: palette.graphMeasured,
  graphExpected: palette.graphExpected,
  graphOverlap: palette.graphOverlap,
};

export const graphPalette: TextStyler[] = palette.graphPalette;

export const formatBanner = (title: string, subtitle: string): string => {
  const border = "=".repeat(72);

  return [
    theme.bannerBorder(border),
    theme.bannerTitle(title),
    theme.bannerSubtitle(subtitle),
    theme.bannerBorder(border),
  ].join("\n");
};

export const formatLabelValue = (
  label: string,
  value: string,
  valueStyle: TextStyler = theme.value,
): string => {
  return `${theme.label(label)} ${valueStyle(value)}`;
};

export const formatBullet = (value: string): string => {
  return `${theme.noteBullet("-")} ${theme.noteText(value)}`;
};
