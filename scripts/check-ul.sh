#!/usr/bin/env bash
set -euo pipefail

TOKEN_ROOT='famil'
PATTERN="\\b${TOKEN_ROOT}y\\b|\\b${TOKEN_ROOT}ies\\b|${TOKEN_ROOT}y[A-Za-z0-9_]*|[A-Za-z0-9_]*${TOKEN_ROOT}y"
SELF_PATH='scripts/check-ul.sh'
PATHS=(src metadata scripts playground docs/contributing README.md)
SCAN_PATHS=()

for path in "${PATHS[@]}"; do
  if [[ -e "$path" ]]; then
    SCAN_PATHS+=("$path")
  fi
done

if [[ ${#SCAN_PATHS[@]} -eq 0 ]]; then
  echo "[ul-guard] no configured paths exist; skipping."
  exit 0
fi

if grep -RinEI "$PATTERN" "${SCAN_PATHS[@]}" 2>/dev/null | grep -v "^${SELF_PATH}:"; then
  echo "::error::Forbidden UL token found in live code/docs — use 'category' (see ADR-0015)."
  exit 1
fi

echo "[ul-guard] no forbidden UL tokens found."
