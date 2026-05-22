import chalk from "chalk";
import { centerAnsi, fitLines, makeFrame, padAnsi } from "@/app/ink/text";
import type { DashboardState } from "@/app/dashboard/ink/types";

export const renderConfirmScreen = (
  state: DashboardState,
  width: number,
  contentAreaHeight: number,
): string[] => {
  const confirm = state.confirm;
  if (confirm === null) {
    return [];
  }

  const confirmChoices = [
    confirm.selectedIndex === 0
      ? chalk.bgBlue.white.bold(` ${confirm.cancelLabel} `)
      : ` ${confirm.cancelLabel} `,
    confirm.selectedIndex === 1
      ? chalk.bgBlue.white.bold(` ${confirm.confirmLabel} `)
      : ` ${confirm.confirmLabel} `,
  ];
  const confirmChoiceRow = confirmChoices.join("    ");
  const confirmWidth = Math.min(
    width,
    Math.max(32, Math.min(72, confirmChoiceRow.length + 10)),
  );
  const confirmInnerWidth = Math.max(1, confirmWidth - 2);
  const messageLines = fitLines({
    lines: [chalk.bold(confirm.message)],
    width: confirmInnerWidth,
    height: Math.max(1, contentAreaHeight - 5),
    wrap: true,
  }).filter((line, index, lines) => {
    return index < lines.length && line.trim().length > 0;
  });
  const confirmLines = [
    ...messageLines,
    "",
    centerAnsi(confirmChoiceRow, confirmInnerWidth),
  ];
  const sidePadding = Math.floor((width - confirmWidth) / 2);
  const pane = makeFrame({
    width: confirmWidth,
    height: Math.max(6, Math.min(contentAreaHeight, confirmLines.length + 2)),
    title: " Confirm ",
    borderColor: chalk.magenta,
    contentLines: confirmLines,
  }).map((line) => {
    return `${" ".repeat(Math.max(0, sidePadding))}${line}`;
  });

  const topPadding = Math.floor((contentAreaHeight - pane.length) / 2);
  return Array.from({ length: contentAreaHeight }, (_, index) => {
    return padAnsi(pane[index - topPadding] ?? "", width);
  });
};
