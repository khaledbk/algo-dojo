# Playground Docs

This folder is the operational guide for extending the terminal playground.

Start here when you need to answer any of these questions:

- Which top-level menu should a new topic belong to?
- Why does `Algorithms` ask for `Practice` or `Measure` before categories?
- Should a topic expose `Read`, `Run`, `Benchmark`, `Quiz`, `Assessment`, `Challenge`, or `Exam`?
- Where should persistent progress and score history live in the menu tree?
- What files are required to add a new algorithm or demo cleanly?
- Which code files own the menu taxonomy and mode wiring?

## Cleanup Rules

- Remove superseded wiring as soon as a new catalog-backed path lands. Do not leave orphan demos, fallback dashboards, or retired registries in `src/` once nothing calls them.
- Keep helpers, types, and constants file-local by default. Export them only when another module or a test actually needs them.
- Keep `npm run check:unused-exports` green. Dynamic runtime-loaded modules under `src/algorithms`, `src/data-structures`, `src/patterns`, and challenge reference files are the only allowlisted export surfaces in that gate.
- When a type or constant becomes shared across app or shell modules, move it to the owning `src/app/types/*` or `src/app/constants/*` module instead of duplicating or re-exporting ad hoc values.

## Document Map

1. `01-menu-taxonomy.md`
   What the main menu means, which topic groups exist, and which learning modes are valid in each group.

2. `02-authoring-guide.md`
   The authoring checklist for new topics: practice algorithms, benchmark algorithms, data structures, design patterns, knowledge modules, challenges, and exams.

## Code Anchors

- `src/app/shell/main.ts`
  Root menu routing. `Algorithms` adds a study-track step (`Practice` or `Measure`) before category and topic selection.

- `src/app/types/topic.ts`
  Source of truth for `TOPIC_GROUP`, `LEARNING_MODE`, `ALGORITHM_TOPIC_CATEGORY`, labels, and preview copy.

- `src/app/catalog/topics.ts`
  Main topic assembler. This file decides which demos land in which top-level group and keeps measured/practice algorithm sources distinct before merging them into `Algorithms`.

- `src/app/flows/algorithms/singleBenchmarkDemoFlow.ts`
  Shared single-demo benchmark runner used by measured algorithms and data-structure benchmark topics.

- `src/app/catalog/sources/practiceAlgorithmTopicSource.ts`
  Source of truth for practice-algorithm topics discovered from `metadata/algorithms`.

- `src/app/catalog/sources/measuredAlgorithmTopicSource.ts`
  Source of truth for measured-algorithm topics discovered from `metadata/algorithms`.

- `metadata/algorithms/**/*.json`
  Source of truth for measured and practice algorithm metadata.

- `src/app/catalog/sources/dataStructureTopicSource.ts`
  Source of truth for data-structure benchmark topics discovered from `metadata/data-structures`.

- `metadata/data-structures/**/*.json`
  Source of truth for data-structure benchmark metadata.

- `src/app/catalog/sources/patternTopicSource.ts`
  Source of truth for pattern topics discovered from `metadata/patterns`.

- `metadata/patterns/*.json`
  Source of truth for pattern read/run metadata.

- `src/app/catalog/sources/knowledgeTopicSource.ts`
  Source of truth for quiz and assessment metadata discovered from `metadata/knowledge`.

- `metadata/knowledge/**/*.json`
  Source of truth for quiz and assessment module payloads.

- `src/app/catalog/sources/challengeTopicSource.ts`
  Source of truth for challenge metadata discovered from `metadata/challenges`.

- `metadata/challenges/**/*.json`
  Source of truth for challenge manifests.

- `src/app/catalog/sources/examTopicSource.ts`
  Source of truth for exam presets discovered from `metadata/exams`.

- `metadata/exams/*.json`
  Source of truth for exam preset metadata.

- `src/app/catalog/scoreboardTopics.ts`
  Catalog publisher for the top-level `Scoreboard` group. It mirrors current quiz, assessment, challenge, and exam inventory into menu topics backed by the local scoreboard runtime.

- `src/app/services/scoreboard/runtime.ts`
  Encrypted local scoreboard ledger. Owns session handles, partial-run persistence, and summary reads used by the shell and the post-run screens.

- `src/app/flows/modes/readMode.ts`
  Shared Read-mode renderer.

- `src/app/flows/modes/runMode.ts`
  Shared Run-mode adapter for typed-input practice algorithms.
