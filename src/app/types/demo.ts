import type { ComplexityOrder } from "@/app/types/algorithms";

export type DemoChartPreview = {
  kind: "benchmark" | "comparison";
  title: string;
  minInputSize: number;
  maxPreviewSize: number;
  series: Array<{
    label: string;
    graphOrder: ComplexityOrder;
  }>;
};

export type SelectOption = {
  key: string;
  label: string;
  hint?: string;
  details?: string | string[];
  lead?: string | string[];
};

export type ConfirmActionOptions = {
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

export type PromptQuestionOptions = {
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  minRows?: number;
  preserveMainText?: boolean;
  scrollMainTextWithArrows?: boolean;
  inputLabel?: string;
};

export type PromptSelectionOptions = {
  backLabel?: string;
  exitLabel?: string;
  headerNote?: string | string[];
  preserveSidePane?: boolean;
};

export type TranscriptSpeed = "fast" | "normal" | "slow";

export type DemoContext = {
  askQuestion: (
    question: string,
    options?: PromptQuestionOptions,
  ) => Promise<string>;
  confirmAction: (
    message: string,
    options?: Omit<ConfirmActionOptions, "message">,
  ) => Promise<boolean>;
  confirmExit: () => Promise<boolean>;
  hasExitConfirmation: () => boolean;
  isBackCommand: (value: string) => boolean;
  normalizeChoice: (value: string) => string;
  transcriptSpeed: TranscriptSpeed;
  promptForSelection: <T extends SelectOption>(
    title: string,
    options: T[],
    navigation?: Pick<
      PromptSelectionOptions,
      "backLabel" | "headerNote" | "preserveSidePane"
    >,
  ) => Promise<T | "back">;
  withExitConfirmation: <T>(
    confirmation: ConfirmActionOptions,
    run: () => Promise<T>,
  ) => Promise<T>;
};

export type DemoRunResult = "back";

export type Demo = {
  key: string;
  label: string;
  details?: string | string[];
  chartPreview?: DemoChartPreview;
  run: (context: DemoContext) => Promise<DemoRunResult | void>;
};
