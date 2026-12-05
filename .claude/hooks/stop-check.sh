#!/usr/bin/env bash
# Stop hook: when a turn changed code, run the static check and the tests before the agent
# finishes. A failure goes back to the agent (exit 2) so it fixes the code first.
set -uo pipefail

# Second stop in a row after this hook blocked: let it finish instead of looping.
if grep -q '"stop_hook_active": *true'; then
  exit 0
fi
cd "$(git rev-parse --show-toplevel)" || exit 0

changed=$(git status --porcelain -- '*.ts' '*.tsx' '*.css' 'package.json' | head -1)
[ -z "$changed" ] && exit 0

if ! output=$(bun run check 2>&1 && bun run test 2>&1); then
  printf 'bun run check / bun run test failed:\n%s\n' "$(printf '%s' "$output" | tail -40)" >&2
  exit 2
fi

# Near-duplicate functions: merge them before finishing (skipped when the tool is missing).
if command -v similarity-ts >/dev/null && ! output=$(bun run similarity 2>&1); then
  printf 'bun run similarity found near-duplicate code; merge it:\n%s\n' "$(printf '%s' "$output" | tail -40)" >&2
  exit 2
fi
