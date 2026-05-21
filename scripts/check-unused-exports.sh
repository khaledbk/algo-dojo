#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

report="$(ts-prune -p tsconfig.unused-exports.json)"

if [[ -z "$report" ]]; then
  exit 0
fi

filtered="$(
  printf '%s\n' "$report" \
    | rg -v '^src/(algorithms|patterns|data-structures)/' \
    | rg -v '^src/challenges/.+/reference\.ts:' \
    || true
)"

if [[ -n "$filtered" ]]; then
  echo "Unused exports detected:"
  printf '%s\n' "$filtered"
  exit 1
fi