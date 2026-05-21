# App Presenters

**Responsibility:** Defines "How it is shown" to the user.

Presenters take raw data emitted by `flows` or `services` and transform it into visual display elements. This encapsulates all strict terminal UI implementation code, with Ink as the active engine and `cli-table3` still used for textual tabular output.

**Rules:**

- Includes charts, tables, code palettes, interactive dashboards, and transcript logs.
- Dashboard state must stay declarative and renderer-friendly so the same flow contracts can survive future engine cleanup.
- **No benchmark timing** strings or orchestration state machines are tracked here.
- Any change to the graphical terminal output limits to these components, keeping algorithms fully decoupled.
