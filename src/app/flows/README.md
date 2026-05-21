# App Flows

**Responsibility:** Defines "What happens" at runtime (Orchestration).

Flows act as the glue between user input, execution logic (`services`), and UI output (`presenters`). They orchestrate the step-by-step sequence in various modes (`run`, `read`, `challenge`, `exam`).

**Rules:**

- They handle sequence control (e.g., Prompt user -> Run benchmark -> Send data to Presenter).
- **No heavy DOM/UI drawing** (e.g., charts, tables) lives here.
- **No heavy benchmarking or algorithms** live here.
