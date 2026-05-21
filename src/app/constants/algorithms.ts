import {
  COMPLEXITY_NAME,
  COMPLEXITY_ORDER,
  type ComplexityName,
  type ComplexityOrder,
} from "@/app/types/algorithms";

const COMPLEXITY_NAME_BY_ORDER: Record<ComplexityOrder, ComplexityName> = {
  [COMPLEXITY_ORDER.constant]: COMPLEXITY_NAME.constant,
  [COMPLEXITY_ORDER.logarithmic]: COMPLEXITY_NAME.logarithmic,
  [COMPLEXITY_ORDER.fractionalPower]: COMPLEXITY_NAME.fractionalPower,
  [COMPLEXITY_ORDER.linear]: COMPLEXITY_NAME.linear,
  [COMPLEXITY_ORDER.linearithmic]: COMPLEXITY_NAME.linearithmic,
  [COMPLEXITY_ORDER.quadratic]: COMPLEXITY_NAME.quadratic,
  [COMPLEXITY_ORDER.exponential]: COMPLEXITY_NAME.exponential,
  [COMPLEXITY_ORDER.factorial]: COMPLEXITY_NAME.factorial,
  [COMPLEXITY_ORDER.linearGraph]: COMPLEXITY_NAME.linearGraph,
};

export const getComplexityName = (order: ComplexityOrder): ComplexityName => {
  return COMPLEXITY_NAME_BY_ORDER[order];
};
