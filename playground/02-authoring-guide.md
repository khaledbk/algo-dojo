# Authoring Guide

This is the checklist for adding new topics without breaking the menu rules.

## 1. Choose the right topic kind first

Do not start by creating files. Start by deciding what the user should do with the topic.

- If the user should inspect the source and then execute a concrete function with custom input, add a practice algorithm.
- If the user should inspect the source and then measure growth, add a measured algorithm or data-structure benchmark topic.
- If the user should inspect object collaboration and then run a worked example, add a design pattern.
- If the user should answer questions, add a knowledge module.
- If the user should submit code for grading, add a challenge.
- If the user should launch a mixed timed preset, add an exam preset.

## 2. Adding a practice algorithm (combined `Read` + `Run`)

Use this for categories like `Strings`, `Sliding Window`, `Two Pointers`, and `Dynamic Programming` when the file exports one concrete user-callable function.

Menu placement: `Algorithms` → `Practice` → `<Category>` → `<Topic>`.

### Required files

- `src/algorithms/<category>/<name>.ts`
- `metadata/algorithms/<category>/<name>.json`

### Required metadata fields

- `key`
- `label`
- `category`
- `summary`
- `complexity`
- `learningNotes`
- `samples`

### To enable the combined screen

Add a typed `runArgs` block to the metadata and keep the schema-shaped `args`
object beside it.

Example:

```json
"args": {
  "type": "object",
  "required": ["text"],
  "properties": {
    "text": { "type": "string" }
  }
},
"runArgs": [
  {
    "name": "text",
    "type": "string",
    "default": "racecar",
    "hint": "text to test"
  }
]
```

Supported argument types:

- `string`
- `number`
- `json`

Use `json` for arrays and object payloads.

### Combined-screen rule

When `args` exists, the topic should auto-launch directly into the combined screen. Do not force the user through a second mode picker. The left side keeps the same explanation and source visible, the input box stays below it, and the right side shows argument details plus the latest input/output.

### Important rule

The playground must call the real exported function from the algorithm file. Do not create a duplicate wrapper implementation for the same behavior.

Algorithm metadata lives under `metadata/algorithms/<category>/`, and `src/app/catalog/sources/practiceAlgorithmTopicSource.ts` publishes those entries into the menu.

The export name is derived from the metadata `key`:

- `is-palindrome` → `isPalindrome`
- `knapsack-01` → `knapsack01`

### Read-only exception

Generic helpers and templates stay `Read`-only. Example: `sliding-window-template`.

## 3. Adding a measured algorithm (`Read` + `Benchmark`)

Use this for `Sort`, `Search`, and `Combinations` topics.

Menu placement: `Algorithms` → `Measure` → `<Category>` → `<Topic>`.

### Required work

1. Add the algorithm implementation under `src/algorithms/<category>/<name>.ts`.
2. Add `metadata/algorithms/<category>/<name>.json` with `"mode": "measured"` and the benchmark metadata fields consumed by `MeasuredAlgorithmTopicSource`.

Single-topic benchmark demos are wired through `src/app/flows/algorithms/singleBenchmarkDemoFlow.ts`.

Compare-all benchmark topics stay separate in `src/app/flows/algorithms/comparisonDemoFlow.ts`; `MeasuredAlgorithmTopicSource` synthesizes them from the discovered sort/search metadata.

### Rule

Measured algorithms do not expose `Run` from metadata. Their second mode is `Benchmark`.

## 4. Adding a data-structure benchmark topic (`Read` + `Benchmark`)

Use this for operational demos such as stacks, queues, linked lists, trees, and graphs.

### Required work

1. Add or update the source file under `src/data-structures/<category>/<name>.ts`.
2. Add the matching metadata file under `metadata/data-structures/<category>/<name>.json`.
3. Run `npm run discover -- --strict` so `DataStructureTopicSource` regenerates the catalog entry.

### Rule

The topic must include:

- a benchmark export referenced by the metadata `entry` field
- a `prepare` export that builds the example shown in the benchmark flow
- readable source tracked through the metadata `module` path for `Read`
- placement under the `Data Structures` group through `src/app/catalog/topics.ts`

Data-structure benchmark topics use the same shared single-topic benchmark runner as measured algorithm topics, but they stay under `Data Structures` in the menu taxonomy.

## 5. Adding a design pattern (`Read` + `Run`)

### Required work

1. Add the source file under `src/patterns/<name>.ts`.
2. Add the matching metadata file under `metadata/patterns/<name>.json`.
3. Export the worked example named by metadata `meta.runEntry` from the pattern module.
4. Run `npm run discover -- --strict` so `PatternTopicSource` regenerates the catalog entry.

Patterns always expose `Read` + `Run`.

## 6. Adding knowledge modules, challenges, and exam presets

### Quiz / Assessment

- Add the module JSON under `metadata/knowledge/quiz/<name>.json` or `metadata/knowledge/assessment/<name>.json`.
- Keep the payload shape compatible with `validateQuizModule` or `validateAssessmentModule`.
- Run `npm run discover -- --strict` so `knowledgeTopicSource` republishes the catalog entry.

### Challenge

- Add the challenge manifest under `metadata/challenges/<category>/<name>.json`.
- Keep the problem statement and reference solution under `src/challenges/<category>/<name>/`.
- Run `npm run discover -- --strict` so `challengeTopicSource` republishes the catalog entry.
- Keep the challenge in the `Challenges` group with `Challenge` mode only.

### Exam

- Add or update a preset in `metadata/exams/<name>.json`.
- Keep the payload compatible with `metadata/_schemas/exam.schema.json`.
- Run `npm run discover -- --strict` so `examTopicSource` republishes the catalog entry.
- Exam topics remain launchers with `Exam` mode only.

## 7. Validation checklist

When you add or change a topic:

1. Run `npm test`.
2. Run `npm run discover -- --strict`.
3. Run `npx tsc --noEmit`.
4. Verify the menu lands in the expected top-level group.
5. For algorithms, verify the topic appears under the correct `Practice` or `Measure` study track.
6. Verify the topic exposes the correct modes for its kind.
7. If the topic supports `Run`, verify the default input produces a sensible output.
8. If the topic supports `Benchmark`, verify the cockpit still mounts and plots data.

## 8. Owning files by responsibility

- `src/app/types/topic.ts`
  Public menu taxonomy and learning-mode vocabulary.

- `src/app/catalog/topics.ts`
  Top-level topic assembly and data-structure read-mode path mapping.

- `src/app/catalog/sources/practiceAlgorithmTopicSource.ts`
  Practice-algorithm topic assembly and automatic combined-screen publication from metadata.

- `src/app/catalog/sources/measuredAlgorithmTopicSource.ts`
  Measured-algorithm topic assembly and compare-all benchmark synthesis from metadata.

- `src/app/catalog/sources/patternTopicSource.ts`
  Pattern topic assembly from `metadata/patterns/*.json` plus module-level `runEntry` exports.

- `src/app/catalog/sources/knowledgeTopicSource.ts`
  Quiz/assessment metadata validation and publication from `metadata/knowledge/**/*.json`.

- `src/app/catalog/sources/challengeTopicSource.ts`
  Challenge manifest validation and publication from `metadata/challenges/**/*.json`.

- `src/app/catalog/sources/examTopicSource.ts`
  Exam preset validation and publication from `metadata/exams/*.json`.

- `src/app/flows/modes/readMode.ts`
  Shared source-reading behavior.

- `src/app/flows/modes/runMode.ts`
  Shared typed-input execution behavior for practice algorithms.
