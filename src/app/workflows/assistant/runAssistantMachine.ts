import { createAssistantWorkflowMachine } from "@/app/workflows/shared/assistantMachine";

export const runAssistantWorkflowMachine = createAssistantWorkflowMachine(
  "runAssistantWorkflow",
);
