#!/usr/bin/env bash
# Suivi logs Docker Compose avec reconnexion auto.
set -uo pipefail

COMPOSE_CMD="${COMPOSE_CMD:?COMPOSE_CMD requis}"
LOG_SERVICES="${LOG_SERVICES:-}"
LOG_TAIL="${LOG_TAIL:-100}"
LOG_WAIT="${LOG_WAIT:-2}"
STACK_LABEL="${STACK_LABEL:-ZoneForge}"

CYAN='\033[36m'
DIM='\033[2m'
YELLOW='\033[33m'
RESET='\033[0m'

run_compose() {
  # shellcheck disable=SC2086
  $COMPOSE_CMD "$@"
}

has_containers() {
  if [ -z "$LOG_SERVICES" ]; then
    run_compose ps -q 2>/dev/null | grep -q .
    return
  fi
  # shellcheck disable=SC2086
  run_compose ps -q $LOG_SERVICES 2>/dev/null | grep -q .
}

wait_for_containers() {
  while ! has_containers; do
    if [ -z "$LOG_SERVICES" ]; then
      echo -e "${YELLOW}[$(date '+%H:%M:%S')]${RESET} Aucun conteneur ${STACK_LABEL} — attente make up (${LOG_WAIT}s)…"
    else
      echo -e "${YELLOW}[$(date '+%H:%M:%S')]${RESET} Conteneurs [${LOG_SERVICES}] absents — attente (${LOG_WAIT}s)…"
    fi
    sleep "$LOG_WAIT"
  done
}

follow_once() {
  if [ -z "$LOG_SERVICES" ]; then
    run_compose logs -f --tail="$LOG_TAIL" --timestamps
  else
    # shellcheck disable=SC2086
    run_compose logs -f --tail="$LOG_TAIL" --timestamps $LOG_SERVICES
  fi
}

cleanup() {
  echo ""
  echo -e "${DIM}make logs arrêté${RESET}"
  exit 0
}
trap cleanup INT TERM

if [ -z "$LOG_SERVICES" ]; then
  svc_label="tous les services"
else
  svc_label="$LOG_SERVICES"
fi

echo ""
echo -e "${CYAN}${STACK_LABEL} — logs${RESET} · ${svc_label}"
echo -e "${DIM}tail=${LOG_TAIL} · reconnexion auto ${LOG_WAIT}s · Ctrl+C quitter${RESET}"
echo ""

while true; do
  wait_for_containers
  echo -e "${DIM}[$(date '+%H:%M:%S')] suivi en cours…${RESET}"
  set +e
  follow_once
  code=$?
  set -e

  echo ""
  if [ "$code" -eq 130 ] || [ "$code" -eq 143 ]; then
    cleanup
  fi
  echo -e "${YELLOW}[$(date '+%H:%M:%S')]${RESET} flux interrompu — reconnexion ${LOG_WAIT}s…"
  sleep "$LOG_WAIT"
done
