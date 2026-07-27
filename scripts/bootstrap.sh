#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export PNPM_HOME="${PNPM_HOME:-$HOME/.local/share/pnpm}"
export PATH="$PNPM_HOME:$PNPM_HOME/bin:$PATH"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm manquant — installe-le via https://pnpm.io/installation"
  exit 1
fi

cp -n .env.example .env || true
make bootstrap
echo "Bootstrap OK. Lance: make dev"
