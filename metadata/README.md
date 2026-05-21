# `metadata/` — Catalog discovery tree

Every file under this tree is one playground topic. The `npm run discover`
script walks the tree, validates each file against the matching schema in
[`_schemas/`](./_schemas/), and writes
`src/app/catalog/catalog.generated.json`. The runtime loads that artifact
once at boot and never walks the filesystem.

See [ADR-0013](../docs/adr/0013-discover-script-and-catalog-reader.md).

## Layout

```
metadata/
  _schemas/                        ← JSON-Schema for every section
  algorithms/<category>/*.json     ← measured + practice (mode discriminator)
  data-structures/<kind>/*.json
  patterns/*.json                  ← flat (category = "gof" for now)
  knowledge/quiz/*.json
  knowledge/assessment/*.json
  challenges/<category>/*.json
  exams/*.json
```

## Adding a topic

1. Drop the JSON file in the right folder (or `npm run scaffold:<section>`).
2. Run `npm run discover --strict` — it fails loudly on any schema or symbol
   error.
3. Restart `npm run play` — the new topic appears in the menu and on the boot
   splash.

No edits to any TypeScript registry. No second commit.
