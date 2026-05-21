import chalk from "chalk";
import { padAnsi } from "@/app/ink/text";

export const renderFooterBar = (value: string, width: number): string => {
  return chalk.bgCyan.black(padAnsi(value, width));
};
