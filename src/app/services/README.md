# App Services

**Responsibility:** Defines "How it is measured, traced, or executed".

Services compute the core mechanics of the learning playground environments. Without caring about how data is displayed, they:

- Run benchmarking logic (execution speed).
- Generate execution traces (step-by-step state captures).
- Handle external processing, like LLM review calls (`ai/`).

**Rules:**

- decoupled from terminal output routines; safe to test purely in-memory.
