// Challenge mode is paste-only. There is NO sandbox, NO code
// execution, EVER. The candidate's submission is text. Grading is performed
// by the AI review gateway against the rubric and reference solution.

import { createChallengeGrader } from "@/ai/grader/challenge";
import type {
  ChallengeGrade,
  ChallengeSpec,
  ChallengeTestVerdict,
} from "@/ai/grader/challenge";
import { getAppDashboard } from "@/app/appDashboard";
import type { DashboardSideMetrics } from "@/app/dashboard/types";
import { showScoreboardEntry } from "@/app/flows/scoreboard";
import { getAppWorkflowCoordinator } from "@/app/runtime/workflows/coordinator";
import {
  createAiReviewSessionGateway,
  ensureAiReviewStartupPreflight,
} from "@/app/services/system/aiPreflight";
import { openScoreboardSession } from "@/app/services/scoreboard/runtime";
import { readProjectFile } from "@/app/services/source/sourceLoader";
import { resolvePromptBackNavigation } from "@/app/shell/prompt/navigation";
import {
  loadChallengeFromManifest,
  loadAllChallengeManifests,
  type ChallengeManifest,
} from "@/challenges/registry";
import type {
  Demo,
  DemoContext,
  DemoRunResult,
  SelectOption,
} from "@/app/types/demo";

const CHALLENGE_REVIEW_STATUS_SECTION_ID = "challenge-review-status";

const renderProblem = async (spec: ChallengeSpec): Promise<string[]> => {
  return [
    spec.problem,
    "",
    "── Rubric (the AI grader checks each one) ──",
    ...spec.rubric.map((item) => `  • ${item}`),
    "",
    "── Test cases ──",
    ...spec.tests.flatMap((test) => [
      `  ${test.id} — ${test.description}`,
      `    input:    ${test.input}`,
      `    expected: ${test.expected}`,
    ]),
    "",
    "Paste your candidate solution next. The AI Assistant will grade it statically",
    "against the reference solution and the rubric — no code is executed.",
  ];
};

const renderGrade = (spec: ChallengeSpec, grade: ChallengeGrade): string[] => {
  const lines: string[] = [];
  const percent = Math.round(
    (grade.totalScore / Math.max(1, grade.maxScore)) * 100,
  );
  const verdict = percent >= 70 ? "PASS" : "REVIEW";

  lines.push(
    `Score: ${grade.totalScore} / ${grade.maxScore}  (${percent}%)  → ${verdict}`,
  );
  if (grade.usedFallback) {
    lines.push(
      grade.fallbackReason === undefined
        ? "[fallback grader — AI gateway unavailable]"
        : `[fallback grader — ${grade.fallbackReason}]`,
    );
  }
  lines.push("");
  lines.push("── Per-test verdicts ──");
  for (const verdict of grade.perTest) {
    lines.push(formatVerdict(verdict));
  }
  lines.push("");
  lines.push("── Rubric coverage ──");
  for (const item of grade.rubricCoverage) {
    lines.push(`  ✓ ${item}`);
  }
  for (const item of grade.rubricMissing) {
    lines.push(`  ✗ ${item}`);
  }
  lines.push("");
  lines.push("── Feedback ──");
  lines.push(grade.feedback);
  lines.push("");
  lines.push("── Reference solution ──");
  lines.push(spec.reference);

  return lines;
};

const formatVerdict = (verdict: ChallengeTestVerdict): string => {
  const icon = verdict.passed ? "✓" : "✗";
  return `  ${icon} ${verdict.testId} (${verdict.score}/10) — ${verdict.rationale}`;
};

const buildChallengePromptSideMetrics = (options: {
  spec: ChallengeSpec;
  reviewEnabled: boolean;
  reviewModel: string;
}): DashboardSideMetrics => {
  return {
    title: `Challenge · ${options.spec.title}`,
    stageLabel: `${options.spec.category} · ${options.spec.language}`,
    rows: [
      ["Rubric", `${options.spec.rubric.length} checkpoints`],
      ["Tests", `${options.spec.tests.length} static cases`],
      ["Mode", "Paste-only · no execution"],
      [
        "Grader",
        options.reviewEnabled ? options.reviewModel : "heuristic fallback",
      ],
    ],
  };
};

const buildChallengeResultSideMetrics = (options: {
  spec: ChallengeSpec;
  grade: ChallengeGrade;
  reviewModel: string;
}): DashboardSideMetrics => {
  const percent = Math.round(
    (options.grade.totalScore / Math.max(1, options.grade.maxScore)) * 100,
  );
  const rubricPercent = Math.round(
    (options.grade.rubricCoverage.length /
      Math.max(1, options.spec.rubric.length)) *
      100,
  );
  const passedTests = options.grade.perTest.filter(
    (item) => item.passed,
  ).length;

  return {
    title: `Challenge · ${options.spec.title}`,
    stageLabel: `Result · ${percent}%`,
    progressPercent: percent,
    primaryMetricLabel: "Rubric",
    primaryMetricPercent: rubricPercent,
    rows: [
      ["Category", options.spec.category],
      ["Language", options.spec.language],
      ["Tests", `${passedTests}/${options.spec.tests.length} passed`],
      ["Score", `${options.grade.totalScore}/${options.grade.maxScore}`],
      [
        "Grader",
        options.grade.usedFallback ? "heuristic fallback" : options.reviewModel,
      ],
    ],
  };
};

export const runChallengeForManifest = async (
  context: DemoContext,
  manifest: ChallengeManifest,
): Promise<DemoRunResult | void> => {
  const runChallenge = async (): Promise<DemoRunResult | void> => {
    return getAppWorkflowCoordinator().runLearningWorkflow<DemoRunResult | void>(
      "challenge",
      manifest.title,
      async (workflow) => {
        const spec = await loadChallengeFromManifest(manifest);
        const aiPreflight = await ensureAiReviewStartupPreflight();
        const gradeChallenge = createChallengeGrader(
          createAiReviewSessionGateway(aiPreflight),
        );
        const reviewEnabled = aiPreflight.mode === "ready";
        const dashboard = getAppDashboard();
        const problemLines = await renderProblem(spec);
        const scoreboardHandle = openScoreboardSession({
          mode: "challenge",
          itemId: manifest.key,
          label: manifest.title,
          topicLabel: manifest.category,
        });

        const emptySnapshot = {
          earnedScore: 0,
          possibleScore: spec.tests.length * 10,
          completionPercent: 0,
          passed: null,
          detailSections: [],
        };

        if (dashboard !== undefined && dashboard.available) {
          dashboard.setSideMetrics(
            buildChallengePromptSideMetrics({
              spec,
              reviewEnabled,
              reviewModel: aiPreflight.config.model,
            }),
          );
          dashboard.showLesson(`Challenge · ${spec.title}`, problemLines);
        } else {
          console.log(`\nChallenge · ${spec.title}`);
          console.log(problemLines.join("\n"));
        }
        workflow.send({ type: "PROMPT_READY" });

        let candidate: string | undefined;

        while (candidate === undefined) {
          const answer = await context.askQuestion(
            "Paste your candidate solution. Submit empty input to cancel.",
            {
              multiline: true,
              minRows: 12,
              placeholder: "// Your solution goes here…",
              hint: "Enter submit · Shift+Enter newline · Backspace delete · Ctrl-B back · Esc quit",
              preserveMainText: true,
              scrollMainTextWithArrows: true,
              inputLabel: "Your solution",
            },
          );

          const backNavigation = resolvePromptBackNavigation(
            answer,
            context.isBackCommand,
          );

          if (backNavigation === "confirmed") {
            workflow.send({ type: "BACK" });
            scoreboardHandle?.abandon(emptySnapshot);
            return "back";
          }

          if (backNavigation === "requested" || answer.trim().length === 0) {
            const confirmed = await context.confirmExit();

            if (confirmed) {
              workflow.send({ type: "BACK" });
              scoreboardHandle?.abandon(emptySnapshot);
              return "back";
            }

            continue;
          }

          candidate = answer;
        }

        workflow.send({ type: "SOLUTION_SUBMITTED" });

        if (dashboard !== undefined && dashboard.available) {
          dashboard.upsertLessonSection(CHALLENGE_REVIEW_STATUS_SECTION_ID, [
            "",
            "── Review status ──",
            reviewEnabled
              ? "Grading with AI Assistant review gateway..."
              : "Grading with heuristic fallback...",
          ]);
        }

        const stopActivitySpinner = dashboard?.startActivitySpinner(
          reviewEnabled
            ? "Grading with AI Assistant review gateway…"
            : "Grading with heuristic fallback…",
        );
        let grade;
        try {
          grade = await gradeChallenge(spec, candidate);
        } finally {
          stopActivitySpinner?.();
        }

        if (grade.usedFallback) {
          dashboard?.log(
            grade.fallbackReason === undefined
              ? "AI review fallback engaged during challenge grading."
              : `AI review fallback · ${grade.fallbackReason}`,
          );
        }

        workflow.send({
          type: "REVIEW_READY",
          reviewMode: grade.usedFallback ? "fallback" : "ai",
        });
        const verdictLines = renderGrade(spec, grade);

        if (dashboard !== undefined && dashboard.available) {
          dashboard.removeLessonSection(CHALLENGE_REVIEW_STATUS_SECTION_ID);
          dashboard.setSideMetrics(
            buildChallengeResultSideMetrics({
              spec,
              grade,
              reviewModel: aiPreflight.config.model,
            }),
          );
          dashboard.showLesson(
            `Challenge · ${spec.title} — Result`,
            verdictLines,
          );
          await dashboard.waitForContinue();
        } else {
          console.log(verdictLines.join("\n"));
          await context.askQuestion("Press Enter to continue", {
            placeholder: "press enter",
          });
        }
        workflow.send({ type: "CONTINUE" });

        const passedPercent = Math.round(
          (grade.totalScore / Math.max(1, grade.maxScore)) * 100,
        );
        scoreboardHandle?.complete({
          earnedScore: grade.totalScore,
          possibleScore: grade.maxScore,
          completionPercent: 100,
          passed: passedPercent >= 70,
          detailSections: [
            {
              id: "tests",
              label: "Per-test verdicts",
              entries: grade.perTest.map((verdict) => {
                return {
                  id: verdict.testId,
                  label: verdict.testId,
                  status: verdict.passed ? "passed" : "failed",
                  earnedScore: verdict.score,
                  possibleScore: 10,
                  completed: true,
                  note: verdict.rationale,
                };
              }),
            },
            {
              id: "rubric",
              label: "Rubric coverage",
              entries: [
                ...grade.rubricCoverage.map((item) => {
                  return {
                    id: `covered-${item}`,
                    label: item,
                    status: "covered",
                    earnedScore: 1,
                    possibleScore: 1,
                    completed: true,
                  };
                }),
                ...grade.rubricMissing.map((item) => {
                  return {
                    id: `missing-${item}`,
                    label: item,
                    status: "missing",
                    earnedScore: 0,
                    possibleScore: 1,
                    completed: true,
                  };
                }),
              ],
            },
          ],
        });
        await showScoreboardEntry(context, {
          mode: "challenge",
          itemId: manifest.key,
        });

        return "back";
      },
    );
  };

  if (context.hasExitConfirmation()) {
    return runChallenge();
  }

  return context.withExitConfirmation(
    {
      message:
        "Leave this challenge session? Your pasted solution and current progress for this run will be lost.",
      confirmLabel: "Yes",
      cancelLabel: "No",
    },
    runChallenge,
  );
};

export const runChallengeMenu = async (
  context: DemoContext,
): Promise<DemoRunResult | void> => {
  const manifests = loadAllChallengeManifests();

  while (true) {
    const options: SelectOption[] = manifests.map((manifest) => {
      return {
        key: manifest.key,
        label: manifest.title,
        details: `${manifest.category} · ${manifest.tests.length} tests`,
      };
    });

    const choice = await context.promptForSelection(
      "Pick a challenge",
      options,
      { backLabel: "Back to modes" },
    );

    if (choice === "back") {
      return "back";
    }

    const manifest = manifests.find((entry) => entry.key === choice.key);
    if (manifest === undefined) {
      continue;
    }

    await runChallengeForManifest(context, manifest);
  }
};

/** Build a demo wrapper for the legacy menu (also used by the new shell). */
export const buildChallengeMenuDemo = (): Demo => {
  return {
    key: "challenge-menu",
    label: "Challenge mode (paste-only)",
    details: "Pick a problem · paste a solution · the AI Assistant grades it.",
    run: (context) => runChallengeMenu(context),
  };
};

// Used by Read mode for challenges (display the problem + reference).
export const previewChallengeProblem = async (
  manifest: ChallengeManifest,
): Promise<string> => {
  return readProjectFile(manifest.problemPath);
};
