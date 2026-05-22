export type SectionBucket = {
  id: string;
  title: string;
  text: string;
  citable: true;
  quoteable: true;
};

export type ExamSourceRef = {
  kind: "quiz" | "assessment" | "challenge";
  itemId: string;
  label: string;
  index: number;
};

export type ScoreboardDetailQuestionPreview = {
  text: string;
  statusTone?: "green" | "red";
};
