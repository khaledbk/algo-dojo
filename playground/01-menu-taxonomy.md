# Menu Taxonomy

This document defines the playground's top-level study areas and the allowed learning modes inside each one.

## Main Rule

Every topic must expose a `Read` mode when the user is expected to inspect code or supporting notes.

The second mode depends on the kind of topic:

- practice algorithm: `Run`
- measured algorithm: `Benchmark`
- data structure: `Benchmark`
- design pattern: `Run`
- knowledge module: `Quiz` or `Assessment`
- coding problem: `Challenge`
- exam preset: `Exam`
- scoreboard entry: `Scoreboard`

## Top-Level Groups

### Algorithms

Menu path:

`Algorithms` → `Practice` or `Measure` → `Category` → `Topic`

This group has two study tracks sourced from different topic builders.

1. Measured algorithms
   Track label: `Measure`
   Categories: `Sort`, `Search`, `Combinations`
   Modes: `Read` + `Benchmark`
   Reason: the value is in measuring asymptotic growth against the Big-O guide.
   Wiring: single-topic benchmark demos share the same benchmark activity substrate as Data Structures; compare-all topics stay on their own comparison flow.

2. Practice algorithms
   Track label: `Practice`
   Categories: `Strings`, `Sliding Window`, `Two Pointers`, `Dynamic Programming`
   Experience: a single combined read-plus-run screen when the metadata declares typed `args`
   Topic launch: no extra mode picker step; selecting the topic opens the combined screen directly.
   Run layout: the left side keeps the explanation and source visible and mounts the input box underneath, so the user can read, scroll, and type on one screen.
   Exception: helper templates such as `sliding-window-template` stay `Read`-only because they are not directly callable user functions.

### Data Structures

Categories: `Stacks`, `Queues`, `Linked Lists`, `Trees`, `Graphs`

Modes: `Read` + `Benchmark`

Reason: these topics are presented as operational workloads. The benchmark is the teaching surface.

Implementation note: these topics stay under the `Data Structures` study area for learning taxonomy, but internally they use the same single-demo benchmark flow as sort, search, and combination topics.

### Design Patterns

Category: `Gang-of-Four`

Modes: `Read` + `Run`

Reason: the user should read the implementation, then execute the worked example.

### Knowledge Modules

Categories: `Quiz`, `Assessment`

Modes:

- `Quiz` topics expose `Quiz`
- `Assessment` topics expose `Assessment`

These are content modules, not code-reading modules, so `Read` is not required here.

### Challenges

Modes: `Challenge`

Reason: the user pastes a candidate solution and the grader evaluates it.

### Exam

Modes: `Exam`

Reason: exam topics are preset launchers, not individual algorithm lessons.

### Scoreboard

Categories: `Quiz`, `Assessment`, `Challenges`, `Exams`

Modes: `Scoreboard`

Reason: this group is the historical progress surface. It reads encrypted local run history and lets the learner inspect highs, completion coverage, partial runs, and the latest saved breakdown for each item.

## Source of Truth

- `src/app/shell/main.ts` inserts the Algorithms-only `Practice` / `Measure` study-track step.
- `src/app/types/topic.ts` defines the public group and mode enums.
- `src/app/types/topic.ts` also defines `ALGORITHM_TOPIC_CATEGORY` for the Algorithms track split.
- `src/app/catalog/topics.ts` assembles the top-level topics.
- `src/app/catalog/scoreboardTopics.ts` publishes one scoreboard topic per quiz module, assessment module, challenge, and exam preset.
- `src/app/catalog/sources/practiceAlgorithmTopicSource.ts` decides which catalog-backed practice algorithms receive `Run`.
- `src/app/catalog/sources/measuredAlgorithmTopicSource.ts` turns measured metadata into single-topic and compare-all benchmark entries.
- `src/app/flows/algorithms/singleBenchmarkDemoFlow.ts` owns the shared single-topic benchmark activity.
- `src/app/flows/algorithms/comparisonDemoFlow.ts` remains the separate comparison-mode implementation.
- `src/app/services/scoreboard/runtime.ts` owns local encrypted persistence plus the run-summary read model.

## Decision Table

| Topic kind                         | Group                 | Required modes                               | Owning files                                                                                                                 |
| ---------------------------------- | --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Sort/Search/Combinations benchmark | Algorithms > Measure  | `Read`, `Benchmark`                          | `metadata/algorithms/**/*.json`, `src/app/catalog/sources/measuredAlgorithmTopicSource.ts`                                   |
| Practice algorithm                 | Algorithms > Practice | Combined `Read` + `Run` when `runArgs` exist | `metadata/algorithms/**/*.json`, `src/app/catalog/sources/practiceAlgorithmTopicSource.ts`, `src/app/flows/modes/runMode.ts` |
| Data structure benchmark topic     | Data Structures       | `Read`, `Benchmark`                          | `metadata/data-structures/**/*.json`, `src/app/catalog/sources/dataStructureTopicSource.ts`, `src/app/catalog/topics.ts`     |
| Design pattern                     | Patterns              | `Read`, `Run`                                | `metadata/patterns/*.json`, `src/app/catalog/sources/patternTopicSource.ts`, `src/app/catalog/topics.ts`                     |
| Quiz module                        | Knowledge             | `Quiz`                                       | `metadata/knowledge/quiz/*.json`, `src/app/catalog/sources/knowledgeTopicSource.ts`, `src/app/demos/quiz.ts`                 |
| Assessment module                    | Knowledge             | `Assessment`                                   | `metadata/knowledge/assessment/*.json`, `src/app/catalog/sources/knowledgeTopicSource.ts`, `src/app/demos/assessment.ts`         |
| Challenge                          | Challenges            | `Challenge`                                  | `metadata/challenges/**/*.json`, `src/app/catalog/sources/challengeTopicSource.ts`, `src/app/flows/modes/challengeMode.ts`   |
| Exam preset                        | Exam                  | `Exam`                                       | `metadata/exams/*.json`, `src/app/catalog/sources/examTopicSource.ts`, `src/app/flows/modes/examMode.ts`                     |
| Scoreboard entry                   | Scoreboard            | `Scoreboard`                                 | `src/app/catalog/scoreboardTopics.ts`, `src/app/services/scoreboard/runtime.ts`, `src/app/flows/scoreboard.ts`               |
