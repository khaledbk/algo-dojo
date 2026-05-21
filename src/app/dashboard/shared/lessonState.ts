export type DashboardLessonSection = {
  id: string;
  lines: string[];
};

const cloneLines = (lines: string[]): string[] => {
  return [...lines];
};

export const createDashboardLessonState = () => {
  let baseLines: string[] = [];
  const sectionOrder: string[] = [];
  const sections = new Map<string, string[]>();

  const ensureSectionOrder = (id: string): void => {
    if (!sectionOrder.includes(id)) {
      sectionOrder.push(id);
    }
  };

  const getRenderedLines = (): string[] => {
    const renderedLines = cloneLines(baseLines);

    for (const id of sectionOrder) {
      const lines = sections.get(id);

      if (lines === undefined || lines.length === 0) {
        continue;
      }

      renderedLines.push(...lines);
    }

    return renderedLines;
  };

  return {
    getBaseLines(): string[] {
      return cloneLines(baseLines);
    },
    setBaseLines(lines: string[]): void {
      baseLines = cloneLines(lines);
    },
    appendBaseLines(lines: string[]): void {
      baseLines = [...baseLines, ...lines];
    },
    getRenderedLines,
    upsertSection(section: DashboardLessonSection): void {
      ensureSectionOrder(section.id);
      sections.set(section.id, cloneLines(section.lines));
    },
    removeSection(id: string): void {
      sections.delete(id);
    },
    clearSections(): void {
      sections.clear();
    },
  };
};
