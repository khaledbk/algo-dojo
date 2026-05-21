import chalk from "chalk";
import { clipAnsi, fitLines, padAnsi, visibleWidth } from "@/app/ink/text";

const TABLE_MIN_COLUMN_WIDTH = 4;

export const renderTable = (options: {
  headers: string[];
  rows: string[][];
  width: number;
  height: number;
}): string[] => {
  const columns = Math.max(1, options.headers.length);
  const separatorWidth = columns + 1;
  const availableWidth = Math.max(
    columns * TABLE_MIN_COLUMN_WIDTH,
    options.width - separatorWidth,
  );
  const desiredWidths = options.headers.map((header, headerIndex) => {
    return Math.max(
      visibleWidth(header),
      ...options.rows.map((row) => visibleWidth(row[headerIndex] ?? "")),
      TABLE_MIN_COLUMN_WIDTH,
    );
  });
  const columnWidths = Array.from(
    { length: columns },
    () => TABLE_MIN_COLUMN_WIDTH,
  );
  let remainingWidth = Math.max(
    0,
    availableWidth - columnWidths.reduce((sum, width) => sum + width, 0),
  );

  while (remainingWidth > 0) {
    let progressed = false;
    const order = desiredWidths
      .map((desiredWidth, index) => ({ desiredWidth, index }))
      .sort((left, right) => right.desiredWidth - left.desiredWidth);

    for (const candidate of order) {
      if (remainingWidth === 0) {
        break;
      }

      if (
        (columnWidths[candidate.index] ?? TABLE_MIN_COLUMN_WIDTH) <
        candidate.desiredWidth
      ) {
        columnWidths[candidate.index] =
          (columnWidths[candidate.index] ?? TABLE_MIN_COLUMN_WIDTH) + 1;
        remainingWidth -= 1;
        progressed = true;
      }
    }

    if (!progressed) {
      let index = 0;

      while (remainingWidth > 0) {
        const columnIndex = index % columnWidths.length;
        columnWidths[columnIndex] =
          (columnWidths[columnIndex] ?? TABLE_MIN_COLUMN_WIDTH) + 1;
        remainingWidth -= 1;
        index += 1;
      }
      break;
    }
  }

  const renderRow = (
    cells: string[],
    format: (value: string) => string,
  ): string => {
    const row = cells.map((cell, index) => {
      const width = columnWidths[index] ?? TABLE_MIN_COLUMN_WIDTH;
      return padAnsi(format(clipAnsi(cell, width)), width);
    });

    return `${chalk.green("│")}${row.join(chalk.green("│"))}${chalk.green("│")}`;
  };

  const separator = chalk.green(
    `├${columnWidths.map((width) => "─".repeat(width)).join("┼")}┤`,
  );
  const tableLines = [
    renderRow(options.headers, (value) => chalk.bold.green(value)),
    separator,
    ...options.rows.map((row) => renderRow(row, (value) => chalk.green(value))),
  ];

  return fitLines({
    lines: tableLines,
    width: options.width,
    height: options.height,
    wrap: false,
  });
};
