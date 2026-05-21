import { loadStartupSnapshot } from "@/app/shell/startup";

export const SHELL_SMOKE_MODE_ENV = "ALGORYTHMICS_SMOKE_MODE";

export const runShellSmokeMode = async (): Promise<boolean> => {
  if (process.env[SHELL_SMOKE_MODE_ENV] !== "1") {
    return false;
  }

  const snapshot = await loadStartupSnapshot({ env: {} });

  console.log(
    JSON.stringify(
      {
        sections: snapshot.catalog.sections.length,
        topics: snapshot.topics.length,
        challenges: snapshot.challengeManifests.length,
        aiMode: snapshot.aiPreflight.mode,
      },
      null,
      2,
    ),
  );

  return true;
};
