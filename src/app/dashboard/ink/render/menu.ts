import chalk from "chalk";
import { renderPreviewLines } from "@/app/dashboard/ink/charts";
import { fitLines, padAnsi } from "@/app/ink/text";
import type { MenuState } from "@/app/dashboard/ink/types";

export const renderMenuListLines = (
  menu: MenuState,
  width: number,
  height: number,
): string[] => {
  const rawLines = menu.items.map((item, index) => {
    const shortcut = `${index + 1}`.padStart(2, " ");
    const resolvingSuffix =
      menu.resolving && index === menu.selectedIndex ? chalk.gray(" …") : "";
    const hint = item.hint === undefined ? "" : chalk.gray(` [${item.hint}]`);
    const line = `${shortcut}. ${item.label}${hint}${resolvingSuffix}`;

    if (index === menu.selectedIndex) {
      return chalk.bgBlue.white.bold(padAnsi(line, width));
    }

    return line;
  });

  const visibleStart = Math.max(
    0,
    Math.min(
      menu.selectedIndex - Math.floor(height / 2),
      Math.max(0, rawLines.length - height),
    ),
  );

  return fitLines({
    lines: rawLines.slice(visibleStart, visibleStart + height),
    width,
    height,
    wrap: false,
  });
};

export const resolveMenuListTitle = (menu: MenuState): string => {
  if (menu.navigation?.preserveSidePane === true) {
    return " Answers ";
  }

  return ` ${menu.title} `;
};

export const renderMenuFocusLines = (menu: MenuState): string[] => {
  const selected = menu.items[menu.selectedIndex];
  const lines: string[] = [chalk.bold.cyan(menu.title)];
  const notes = menu.navigation?.headerNote;
  const prioritizeSelection = menu.navigation?.preserveSidePane === true;

  const appendHeaderNotes = () => {
    if (notes === undefined) {
      return;
    }

    for (const note of Array.isArray(notes) ? notes : [notes]) {
      lines.push(chalk.gray(note));
    }
  };

  const appendSelectedDetails = () => {
    if (selected === undefined) {
      return;
    }

    lines.push(chalk.bold.yellow(selected.label));

    if (selected.chartPreview !== undefined) {
      lines.push(
        ...renderPreviewLines({
          title: selected.chartPreview.title,
          kind: selected.chartPreview.kind,
          minInputSize: selected.chartPreview.minInputSize,
          maxPreviewSize: selected.chartPreview.maxPreviewSize,
          series: selected.chartPreview.series,
        }),
      );
    } else {
      for (const lead of Array.isArray(selected.lead)
        ? selected.lead
        : selected.lead === undefined
          ? []
          : [selected.lead]) {
        lines.push(lead);
      }
      const details = Array.isArray(selected.details)
        ? selected.details
        : selected.details === undefined
          ? []
          : [selected.details];
      if (details.length > 0) {
        lines.push("");
        lines.push(...details);
      }
    }
  };

  if (prioritizeSelection) {
    if (selected !== undefined) {
      lines.push("");
      appendSelectedDetails();
    }
    if (notes !== undefined) {
      lines.push("");
      appendHeaderNotes();
    }
    return lines;
  }

  appendHeaderNotes();

  if (selected !== undefined) {
    lines.push("");
    appendSelectedDetails();
  }

  return lines;
};

export const fitMenuPaneLines = (options: {
  lines: string[];
  width: number;
  height: number;
  scroll: number;
}): string[] => {
  return fitLines({
    lines: options.lines,
    width: Math.max(1, options.width),
    height: Math.max(1, options.height),
    scroll: options.scroll,
    wrap: true,
  });
};
