#!/usr/bin/env bash
# Rafraîchit make status en continu.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STATUS_SH="${ROOT_DIR}/scripts/status.sh"
INTERVAL="${STATUS_INTERVAL:-4}"

CYAN='\033[36m'
DIM='\033[2m'
RESET='\033[0m'

if [ -z "${COMPOSE_CMD:-}" ]; then
  echo "COMPOSE_CMD requis" >&2
  exit 1
fi

export COMPOSE_CMD API_URL WEB_PORT STACK_LABEL STACK_MODE_FILE EXPECTED_SERVICES
export COMPACT=1 NO_FOOTER=1

cleanup() {
  tput cnorm 2>/dev/null || true
  echo ""
  echo -e "${DIM}status-watch arrêté${RESET}"
  exit 0
}
trap cleanup INT TERM

tput civis 2>/dev/null || true

while true; do
  if command -v tput >/dev/null 2>&1; then
    tput clear 2>/dev/null || clear
  else
    clear
  fi

  echo -e "${DIM}$(date '+%Y-%m-%d %H:%M:%S')${RESET} · every ${INTERVAL}s · ${CYAN}Ctrl+C${RESET} quit · ${CYAN}make logs${RESET}"
  echo ""

  bash "$STATUS_SH" || true

  echo ""
  echo -e "${DIM}── make logs · make logs-api · make status ──${RESET}"
  sleep "$INTERVAL"
done
