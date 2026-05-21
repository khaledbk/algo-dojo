import { readCatalog, type Catalog } from "@/app/catalog/catalogReader";
import { validateQuizModule } from "@/content/qcm/schema";
import { validateAssessmentModule } from "@/content/assessment/schema";
import type { ContentRepository } from "@/content/types";

const readSectionItems = (
  catalog: Catalog,
  sectionName: string,
): Array<{ category: string; source: string; value: unknown }> => {
  const section = catalog.sections.find(
    (entry) => entry.section === sectionName,
  );
  if (section === undefined) {
    return [];
  }

  return section.categories.flatMap((category) => {
    return category.items.map((item) => {
      return {
        category: category.category,
        source: item.source,
        value: item.meta,
      };
    });
  });
};

export type ContentRepositoryLoadEvent = {
  section: "quiz" | "assessment";
  category: string;
  source: string;
  label: string;
  questionCount: number;
};

export const loadContentRepository = (
  options: {
    catalog?: Catalog;
    onModuleLoaded?: (event: ContentRepositoryLoadEvent) => void;
  } = {},
): ContentRepository => {
  const catalog = options.catalog ?? readCatalog();
  const quizModules = readSectionItems(catalog, "quiz").map((entry) => {
    const module = validateQuizModule(entry.value, entry.source);
    options.onModuleLoaded?.({
      section: "quiz",
      category: entry.category,
      source: entry.source,
      label: module.moduleLabel,
      questionCount: module.questions.length,
    });
    return module;
  });
  const assessmentModules = readSectionItems(catalog, "assessment").map(
    (entry) => {
      const module = validateAssessmentModule(entry.value, entry.source);
      options.onModuleLoaded?.({
        section: "assessment",
        category: entry.category,
        source: entry.source,
        label: module.moduleLabel,
        questionCount: module.questions.length,
      });
      return module;
    },
  );

  return {
    quizModules,
    assessmentModules,
    summary: {
      quizModuleCount: quizModules.length,
      quizQuestionCount: quizModules.reduce((total, module) => {
        return total + module.questions.length;
      }, 0),
      assessmentModuleCount: assessmentModules.length,
      assessmentQuestionCount: assessmentModules.reduce((total, module) => {
        return total + module.questions.length;
      }, 0),
    },
  };
};

export const formatContentSummary = (repository: ContentRepository): string => {
  return [
    `Loaded ${repository.summary.quizModuleCount} QCM modules`,
    `(${repository.summary.quizQuestionCount} questions)`,
    `and ${repository.summary.assessmentModuleCount} assessment modules`,
    `(${repository.summary.assessmentQuestionCount} questions).`,
  ].join(" ");
};
