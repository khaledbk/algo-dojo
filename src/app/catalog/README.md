# App Catalog

**Responsibility:** Defines "What exists" in the application.

This layer handles the registration and discovery of all data elements: algorithms, data structures, patterns, challenges, and exams. It loads metadata, descriptions, complexities, and holds reference pointers to the implementations.

**Rules:**

- **No execution logic** lives here.
- **No UI rendering** lives here.
- It parses filesystem boundaries and schemas to validate the structural map of the app.
