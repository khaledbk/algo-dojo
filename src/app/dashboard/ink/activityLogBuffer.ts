export type DashboardActivityLogBuffer = {
  lines: string[];
  spinnerIndex: number;
};

const trimActivityLogBuffer = (
  buffer: DashboardActivityLogBuffer,
  historyLimit: number,
): DashboardActivityLogBuffer => {
  if (buffer.lines.length <= historyLimit) {
    return buffer;
  }

  const overflow = buffer.lines.length - historyLimit;
  const trimmedLines = buffer.lines.slice(overflow);
  if (buffer.spinnerIndex < 0) {
    return {
      lines: trimmedLines,
      spinnerIndex: -1,
    };
  }

  const nextSpinnerIndex = buffer.spinnerIndex - overflow;
  return {
    lines: trimmedLines,
    spinnerIndex:
      nextSpinnerIndex >= 0 && nextSpinnerIndex < trimmedLines.length
        ? nextSpinnerIndex
        : -1,
  };
};

export const appendActivityLogLine = (
  buffer: DashboardActivityLogBuffer,
  line: string,
  historyLimit: number,
): DashboardActivityLogBuffer => {
  return trimActivityLogBuffer(
    {
      lines: [...buffer.lines, line],
      spinnerIndex: buffer.spinnerIndex,
    },
    historyLimit,
  );
};

export const replaceActivitySpinnerLine = (
  buffer: DashboardActivityLogBuffer,
  line: string | null,
  historyLimit: number,
): DashboardActivityLogBuffer => {
  const nextLines = [...buffer.lines];
  let nextSpinnerIndex = buffer.spinnerIndex;

  if (nextSpinnerIndex >= 0 && nextSpinnerIndex < nextLines.length) {
    if (line === null) {
      nextLines.splice(nextSpinnerIndex, 1);
      nextSpinnerIndex = -1;
    } else {
      nextLines[nextSpinnerIndex] = line;
    }
  } else if (line !== null) {
    nextLines.push(line);
    nextSpinnerIndex = nextLines.length - 1;
  } else {
    nextSpinnerIndex = -1;
  }

  return trimActivityLogBuffer(
    {
      lines: nextLines,
      spinnerIndex: nextSpinnerIndex,
    },
    historyLimit,
  );
};
