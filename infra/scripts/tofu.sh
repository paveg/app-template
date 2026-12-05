#!/usr/bin/env bash
# Runs tofu in infra/ with its secrets: from infra/.env.local when create-tokens.sh wrote it
# (SECRETS=file), else from 1Password through infra/op.env.
#   infra/scripts/tofu.sh init | plan | apply | output …
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -e .env.local ]; then
  set -a
  # shellcheck source=/dev/null
  . ./.env.local
  set +a
  exec tofu "$@"
fi
if ! command -v op >/dev/null; then
  echo "tofu.sh: no infra/.env.local and no 1Password CLI; run infra/scripts/create-tokens.sh first." >&2
  exit 1
fi
exec op run --env-file=op.env -- tofu "$@"
