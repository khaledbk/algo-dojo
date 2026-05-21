import { benchmarkAssistantWorkflowMachine } from "@/app/workflows/assistant/benchmarkAssistantMachine";
import { runAssistantWorkflowMachine } from "@/app/workflows/assistant/runAssistantMachine";
import { scoreboardAssistantWorkflowMachine } from "@/app/workflows/assistant/scoreboardAssistantMachine";
import { assessmentSessionWorkflowMachine } from "@/app/workflows/learning/assessmentSessionMachine";
import { benchmarkModeWorkflowMachine } from "@/app/workflows/learning/benchmarkModeMachine";
import { challengeSessionWorkflowMachine } from "@/app/workflows/learning/challengeSessionMachine";
import { examSessionWorkflowMachine } from "@/app/workflows/learning/examSessionMachine";
import { quizSessionWorkflowMachine } from "@/app/workflows/learning/quizSessionMachine";
import { readModeWorkflowMachine } from "@/app/workflows/learning/readModeMachine";
import { runModeWorkflowMachine } from "@/app/workflows/learning/runModeMachine";
import { scoreboardSessionWorkflowMachine } from "@/app/workflows/learning/scoreboardSessionMachine";
import { traceModeWorkflowMachine } from "@/app/workflows/learning/traceModeMachine";
import { benchmarkChartWorkflowMachine } from "@/app/workflows/shell/benchmarkChartMachine";
import { benchmarkNextStepWorkflowMachine } from "@/app/workflows/shell/benchmarkNextStepMachine";
import { comparisonChartWorkflowMachine } from "@/app/workflows/shell/comparisonChartMachine";
import { confirmWorkflowMachine } from "@/app/workflows/shell/confirmMachine";
import { continueWorkflowMachine } from "@/app/workflows/shell/continueMachine";
import { menuWorkflowMachine } from "@/app/workflows/shell/menuMachine";
import { promptWorkflowMachine } from "@/app/workflows/shell/promptMachine";
import { rootNavigationWorkflowMachine } from "@/app/workflows/shell/rootNavigationMachine";
import { startupWorkflowMachine } from "@/app/workflows/shell/startupMachine";

export const shellWorkflowDefinitions = [
  {
    id: startupWorkflowMachine.id,
    domain: "shell",
    machine: startupWorkflowMachine,
  },
  {
    id: rootNavigationWorkflowMachine.id,
    domain: "shell",
    machine: rootNavigationWorkflowMachine,
  },
  {
    id: menuWorkflowMachine.id,
    domain: "shell",
    machine: menuWorkflowMachine,
  },
  {
    id: promptWorkflowMachine.id,
    domain: "shell",
    machine: promptWorkflowMachine,
  },
  {
    id: continueWorkflowMachine.id,
    domain: "shell",
    machine: continueWorkflowMachine,
  },
  {
    id: confirmWorkflowMachine.id,
    domain: "shell",
    machine: confirmWorkflowMachine,
  },
  {
    id: benchmarkChartWorkflowMachine.id,
    domain: "shell",
    machine: benchmarkChartWorkflowMachine,
  },
  {
    id: comparisonChartWorkflowMachine.id,
    domain: "shell",
    machine: comparisonChartWorkflowMachine,
  },
  {
    id: benchmarkNextStepWorkflowMachine.id,
    domain: "shell",
    machine: benchmarkNextStepWorkflowMachine,
  },
] as const;

export const learningWorkflowDefinitions = [
  {
    id: readModeWorkflowMachine.id,
    domain: "learning",
    machine: readModeWorkflowMachine,
  },
  {
    id: runModeWorkflowMachine.id,
    domain: "learning",
    machine: runModeWorkflowMachine,
  },
  {
    id: traceModeWorkflowMachine.id,
    domain: "learning",
    machine: traceModeWorkflowMachine,
  },
  {
    id: benchmarkModeWorkflowMachine.id,
    domain: "learning",
    machine: benchmarkModeWorkflowMachine,
  },
  {
    id: quizSessionWorkflowMachine.id,
    domain: "learning",
    machine: quizSessionWorkflowMachine,
  },
  {
    id: assessmentSessionWorkflowMachine.id,
    domain: "learning",
    machine: assessmentSessionWorkflowMachine,
  },
  {
    id: challengeSessionWorkflowMachine.id,
    domain: "learning",
    machine: challengeSessionWorkflowMachine,
  },
  {
    id: examSessionWorkflowMachine.id,
    domain: "learning",
    machine: examSessionWorkflowMachine,
  },
  {
    id: scoreboardSessionWorkflowMachine.id,
    domain: "learning",
    machine: scoreboardSessionWorkflowMachine,
  },
] as const;

export const assistantWorkflowDefinitions = [
  {
    id: benchmarkAssistantWorkflowMachine.id,
    domain: "assistant",
    machine: benchmarkAssistantWorkflowMachine,
  },
  {
    id: runAssistantWorkflowMachine.id,
    domain: "assistant",
    machine: runAssistantWorkflowMachine,
  },
  {
    id: scoreboardAssistantWorkflowMachine.id,
    domain: "assistant",
    machine: scoreboardAssistantWorkflowMachine,
  },
] as const;

export const appWorkflowDefinitions = [
  ...shellWorkflowDefinitions,
  ...learningWorkflowDefinitions,
  ...assistantWorkflowDefinitions,
] as const;

export const appWorkflowIds = appWorkflowDefinitions.map((entry) => entry.id);
