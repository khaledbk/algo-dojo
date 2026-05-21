# Assessment

CLI playground for practicing algorithms, data structures, patterns, and knowledge drills.

Run algorithms, compare growth curves, practice QCM and assessment questions, and extend the repo with your own modules when you want a ready-made learning playground instead of starting from scratch.

The repo is plug-and-play through a metadata catalog: add content in the expected `metadata/**` location, run discovery, and the menu picks it up without hand-editing registries.

## What It Includes

- Runnable design-pattern demos.
- Sort, search, backtracking, and data-structure benchmark demos.
- Quiz and assessment knowledge modules discovered from `metadata/knowledge/**/*.json`.
- Challenge manifests discovered from `metadata/challenges/**/*.json` with challenge source kept under `src/challenges/**`.
- Exam presets discovered from `metadata/exams/*.json`.
- Optional AI-assisted assessment-answer and challenge grading through one OpenAI-compatible gateway that works with local Ollama `/v1` or hosted providers.
- A persistent terminal dashboard with charts, tables, logs, and score tracking.

## Quick Start

```bash
nvm use
npm install
# mandatory everytime we need to update / generate a new catalog for the playground (even first time only!)
npm run discover
npm run play
```

Target runtime baseline:

- Node `25.5.0` or newer.
- `.nvmrc` is pinned so `nvm use` lands on the expected SEA-capable version.

## Build and Package

The repo now has a production build path in addition to the contributor `tsx` path:

```bash
npm run build
npm run smoke:build
npm run build:sea
npm run smoke:sea
```

That emits:

- `build/index.js` — compiled CLI entrypoint for npm/global installs.
- `build/sea/sea-config.json` — generated Node SEA config for executable builds.
- `build/sea/algorythims-playground` — SEA executable once `npm run build:sea` succeeds.

To generate the SEA executable once Node `25.5.0+` is active:

```bash
npm run build:sea
```

On macOS, the build script signs the generated binary automatically with ad-hoc signing so it can launch locally.

## Color Mode

The terminal UI now auto-detects dark vs light terminals from `COLORFGBG` when your terminal exposes it.

If the detection is wrong on your setup, force the palette explicitly:

```bash
PLAYGROUND_COLOR_MODE=dark npm run play
PLAYGROUND_COLOR_MODE=light npm run play
```

## Keyboard Navigation

The helper bar at the bottom of the dashboard now reflects only the actions that are actually available on the current screen.

- Menus now show only the real submenu choices. Back, quit, and session-exit actions no longer consume list rows.
- Menus, lessons, results, and other non-input screens use `Esc` to quit and `Backspace` to go back.
- Focused text input keeps `Backspace` for editing, uses `Ctrl-B` to go back, and uses `Esc` to quit.
- Text prompts submit with `Enter`. Multiline prompts add a new line with `Shift+Enter`.

## Screenshots

### Practice

Runnable practice algorithm with source, examples, and live input/output.

![Practice algorithm run](screenshots/practice-run-is-palindrome.png)

### Benchmark

Source-backed benchmark with chart, bars, timing table, and an inline AI assistant prompt when the benchmark assistant is enabled.

![Algorithm benchmark dashboard](screenshots/benchmark-quick-sort.png)

### Pattern

Merged read-plus-run design-pattern screen with worked example output and a follow-up AI assistant prompt for the run snapshot.

![Design pattern run](screenshots/pattern-composite-run.png)

### Quiz

Multiple-choice knowledge session with progress, scoring, and activity log.

![Quiz dashboard](screenshots/knowledge-quiz-react.png)

### Assessment

Open-answer assessment session with rubric-aware dashboard.

![Assessment dashboard](screenshots/knowledge-assessment-nestjs.png)

## Scripts

- `npm run play` — start the interactive playground.
- `npm run build` — compile the CLI and generate SEA config.
- `npm run build:sea` — build the Node SEA executable from the generated config.
- `npm run discover` — rebuild the generated catalog from `metadata/**`.
- `npm run smoke` — run the smoke test entrypoint.
- `npm run smoke:build` — verify the compiled build output.
- `npm run smoke:sea` — verify the generated SEA executable.
- `npm run test` — run the test suite.
- `npm run check` — type-check, lint, and formatting check.
- `npm run format` — format the project.

## Plug-and-Play Model

The extension flow is intentionally simple:

1. Put metadata in the right `metadata/**` folder.
2. Keep executable source beside the owning runtime area only when the topic needs code.
3. Run `npm run discover` or any command that triggers discovery (`npm run play`, `npm run test`, `npm run check`).
4. The generated catalog updates the menu automatically.

Current source-of-truth folders:

- `metadata/algorithms/**/*.json` for measured and practice algorithm topics.
- `metadata/data-structures/**/*.json` for data-structure topics.
- `metadata/patterns/*.json` for pattern topics.
- `metadata/knowledge/quiz/*.json` and `metadata/knowledge/assessment/*.json` for knowledge modules.
- `metadata/challenges/**/*.json` for challenge manifests, with problem/reference code under `src/challenges/**`.
- `metadata/exams/*.json` for exam presets.

## Playground Docs

Playground authoring and menu rules live under `playground`:

- `playground/README.md` — index for the playground docs.
- `playground/01-menu-taxonomy.md` — top-level menu groups and allowed modes.
- `playground/02-authoring-guide.md` — how to add algorithms, data structures, patterns, knowledge modules, and exams.

## Add Your Own Content

This repo is meant to be extended.

1. Add the new metadata file under the correct `metadata/**` folder.
2. Add source code only if the topic type needs executable behavior, for example under `src/challenges/**`, `src/algorithms/**`, `src/data-structures/**`, or `src/patterns/**`.
3. Run `npm run check && npm test`.

For knowledge modules, no manual import registration is needed. Discovery and the catalog reader publish them into the menu.

Minimal quiz module at `metadata/knowledge/quiz/<name>.json`:

```json
{
  "kind": "qcm",
  "moduleKey": "graphs",
  "moduleLabel": "Graphs",
  "description": "Core graph practice questions.",
  "version": 1,
  "passingScore": 6,
  "questions": [
    {
      "id": "graph-bfs-cost",
      "prompt": "What is the time complexity of BFS on an adjacency-list graph?",
      "level": "easy",
      "score": 2,
      "type": "multiple-choice",
      "explanation": "BFS visits each vertex and edge at most once, so it is O(V + E).",
      "answers": [
        { "id": "a", "label": "O(log n)", "isCorrect": false },
        { "id": "b", "label": "O(V + E)", "isCorrect": true }
      ]
    }
  ]
}
```

Minimal assessment module at `metadata/knowledge/assessment/<name>.json`:

```json
{
  "kind": "assessment",
  "moduleKey": "ddd",
  "moduleLabel": "DDD",
  "description": "Open-answer DDD prompts.",
  "version": 1,
  "maxAttempts": 3,
  "passingScore": 6,
  "questions": [
    {
      "id": "bounded-context",
      "prompt": "Explain what a bounded context is and why a canonical model can create coupling.",
      "level": "mid",
      "score": 6,
      "referenceAnswer": "A bounded context is a language and model boundary with its own consistent model.",
      "gradingRubric": [
        "Defines bounded context as a language/model boundary.",
        "Explains why shared canonical models create coupling."
      ]
    }
  ]
}
```

## Optional AI Review

Copy `.env.example` to `.env` and choose an explicit provider with `AI_REVIEW_PROVIDER`.

The gateway now keeps provider identity separate from transport selection:

- `ollama-local` and `ollama-cloud` target native Ollama endpoints.
- `openai` and `openrouter` use the `openai` SDK or the matching provider root.
- `openai-compatible` is the escape hatch for any `/v1`-style gateway, including local Ollama compatibility mode.
- Assessment sessions and challenge sessions run a startup preflight. If the provider, model, or access check fails, that session downgrades to the local heuristic fallback immediately instead of retrying the same blocked AI call on every answer.

Config precedence is intentional:

- `AI_REVIEW_*` values are feature-level overrides.
- Provider-specific values such as `OLLAMA_API_KEY` or `OPENROUTER_API_KEY` are the default block for that provider.
- If both are present, the `AI_REVIEW_*` value wins.

Examples:

```bash
AI_REVIEW_PROVIDER=ollama-local
OLLAMA_BASE_URL=http://127.0.0.1:11434/api
OLLAMA_MODEL=qwen3.5:0.8b
OLLAMA_API_KEY=ollama
```

```bash
AI_REVIEW_PROVIDER=ollama-cloud
OLLAMA_BASE_URL=https://ollama.com/api
OLLAMA_MODEL=qwen3.5
OLLAMA_API_KEY=replace-me
```

```bash
AI_REVIEW_PROVIDER=openai
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4.1-mini
OPENAI_API_KEY=replace-me
```

```bash
AI_REVIEW_PROVIDER=openrouter
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=openai/gpt-5.2
OPENROUTER_API_KEY=replace-me
```

```bash
AI_REVIEW_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_BASE_URL=http://127.0.0.1:11434/v1
OPENAI_COMPATIBLE_MODEL=qwen3.5:0.8b
OPENAI_COMPATIBLE_API_KEY=ollama
```

Today this remains environment-driven by default.This means that the gateway still exposes a runtime override path for a future settings screen, but I did not yet added an in-app configuration UI. Soon may be !

## Why This Repo Exists

The goal is simple:

- learn while playing,
- keep the playground ready to run,
- let anyone add new sections, modules, and questions without rebuilding the app from zero.

## Thanks

Special thanks to the libraries that made the terminal experience possible:

- `Ink` and `React` for the active terminal dashboard and interaction engine.
- `chalk` and `chalk-animation` for readable and playful terminal feedback.
- `ora` for loading states.
- `cli-table3` for transcript and timing tables.
- `drawille` for low-level terminal chart rendering primitives inside the dashboard.

## Contributing

Issues, content additions, fixes, and improvements are welcome.

If you add new learning modules, keep them small, validated, and easy to extend.

## License

MIT.

Use it, adapt it, share it.
