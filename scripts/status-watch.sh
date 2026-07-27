#!/usr/bin/env bash
# Boucle status style JobbingTrack (écran alternatif, intervalle 4-9).
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STATUS_SH="${ROOT_DIR}/scripts/status.sh"
INTERVAL="${STATUS_INTERVAL:-4}"
ALTSCREEN="${ALTSCREEN:-1}"
CLEAR="${CLEAR:-0}"

CYAN='\033[36m'
YELLOW='\033[33m'
DIM='\033[2m'
RESET='\033[0m'

if [ -z "${COMPOSE_CMD:-}" ]; then
  echo "COMPOSE_CMD requis" >&2
  exit 1
fi

if ! [[ "$INTERVAL" =~ ^[0-9]+$ ]] || (( INTERVAL < 2 )); then
  INTERVAL=4
fi

export COMPOSE_CMD API_URL WEB_PORT API_PORT STACK_LABEL STACK_MODE_FILE EXPECTED_SERVICES
export COMPACT=1 NO_FOOTER=1

set_term_title() { printf '\033]0;%s\007' "$1" 2>/dev/null || true; }

cleanup() {
  set_term_title ""
  if [[ "$ALTSCREEN" == "1" ]]; then
    printf '\033[?1049l\033[0m' 2>/dev/null || true
  fi
  tput cnorm 2>/dev/null || true
  stty sane 2>/dev/null || true
  echo ""
  echo -e "${DIM}status-watch arrêté${RESET}"
}
trap cleanup INT TERM EXIT

set_term_title "ZoneForge status"
tput civis 2>/dev/null || true

if [[ "$ALTSCREEN" == "1" ]]; then
  printf '\033[?1049h\033[2J\033[H'
fi

wait_interval() {
  local waited=0
  local step=1
  while (( waited < INTERVAL )); do
    local remaining=$((INTERVAL - waited))
    local chunk=$((remaining < step ? remaining : step))
    local key=""
    if IFS= read -r -t "$chunk" -n 1 key 2>/dev/null; then
      case "$key" in
        2|3|4|5|6|7|8|9)
          INTERVAL="$key"
          printf '%b\n' "\033[0;32m⏱ Intervalle : ${INTERVAL}s\033[0m"
          return 0
          ;;
        q|Q) exit 0 ;;
      esac
    fi
    waited=$((waited + chunk))
  done
}

while true; do
  if [[ "$ALTSCREEN" == "1" ]]; then
    printf '\033[2J\033[H'
  elif [[ "$CLEAR" == "1" ]]; then
    clear 2>/dev/null || tput clear 2>/dev/null || true
  fi

  echo -e "${CYAN}📊 ZoneForge status-watch${RESET} — ${YELLOW}${INTERVAL}s${RESET} · ${DIM}touches 2-9 = intervalle · Ctrl+C / q${RESET}"
  echo -e "${DIM}$(date '+%Y-%m-%d %H:%M:%S')${RESET} · ${CYAN}make logs${RESET} dans un autre terminal"
  echo ""

  bash "$STATUS_SH" || true

  echo ""
  echo -e "${DIM}── make logs · make logs-api · make up-full ──${RESET}"
  wait_interval
done
