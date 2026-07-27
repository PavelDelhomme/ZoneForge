#!/usr/bin/env bash
# Affiche l'état de la stack ZoneForge (dev / preprod / prod).
# Usage : COMPOSE_CMD="docker compose ..." API_URL=... WEB_PORT=... scripts/status.sh
set -uo pipefail

COMPOSE_CMD="${COMPOSE_CMD:?COMPOSE_CMD requis}"
API_URL="${API_URL:-http://localhost:4000}"
WEB_PORT="${WEB_PORT:-3000}"
LABEL="${STACK_LABEL:-ZoneForge}"
MODE_FILE="${STACK_MODE_FILE:-}"
SERVICES_CSV="${EXPECTED_SERVICES:-postgres,redis}"
COMPACT="${COMPACT:-0}"
NO_FOOTER="${NO_FOOTER:-0}"

CYAN='\033[36m'
GREEN='\033[32m'
RED='\033[31m'
YELLOW='\033[33m'
DIM='\033[2m'
RESET='\033[0m'

ok()   { echo -e "  ${GREEN}✓${RESET} $*"; }
ko()   { echo -e "  ${RED}✗${RESET} $*"; }
warn() { echo -e "  ${YELLOW}!${RESET} $*"; }

run_compose() {
  # Évite eval + $* (casse les {{.Field}} et quotes du format compose)
  # shellcheck disable=SC2086
  $COMPOSE_CMD "$@"
}

IFS=',' read -r -a SERVICES <<< "$SERVICES_CSV"

echo ""
echo -e "${CYAN}${LABEL} — statut${RESET}"
if [ -n "$MODE_FILE" ] && [ -f "$MODE_FILE" ]; then
  echo -e "${DIM}mode: $(cat "$MODE_FILE")${RESET}"
fi
echo ""

echo "── Conteneurs ──"
if ! run_compose ps -a --format 'table {{.Service}}\t{{.Name}}\t{{.Status}}\t{{.Ports}}' 2>/dev/null; then
  ko "Impossible de lister les conteneurs (docker compose disponible ?)"
  exit 1
fi
echo ""

echo "── Services attendus ──"
RUNNING=0
EXPECTED=${#SERVICES[@]}

for svc in "${SERVICES[@]}"; do
  [ -z "$svc" ] && continue
  state=$(run_compose ps -a "$svc" --format '{{.State}}' 2>/dev/null | head -1 || true)
  status=$(run_compose ps -a "$svc" --format '{{.Status}}' 2>/dev/null | head -1 || true)
  health=$(run_compose ps -a "$svc" --format '{{.Health}}' 2>/dev/null | head -1 || true)

  if [ -z "$state" ]; then
    ko "$svc — absent"
    continue
  fi

  if [ "$state" = "running" ]; then
    RUNNING=$((RUNNING + 1))
    extra=""
    [ -n "$health" ] && [ "$health" != " " ] && extra=" · health: $health"
    ok "$svc — $status$extra"
  else
    ko "$svc — $status (état: $state)"
  fi
done

echo ""
echo -e "  → ${RUNNING}/${EXPECTED} services en cours d'exécution"
echo ""

echo "── API ──"
HEALTH_URL="${API_URL%/}/api/health"
if curl -sf --max-time 5 "$HEALTH_URL" >/tmp/zoneforge-health.json 2>/dev/null; then
  ok "API joignable — $HEALTH_URL"
  if [ "$COMPACT" != "1" ]; then
    if command -v python3 >/dev/null 2>&1; then
      python3 -m json.tool /tmp/zoneforge-health.json 2>/dev/null | sed 's/^/    /' || cat /tmp/zoneforge-health.json
    else
      sed 's/^/    /' /tmp/zoneforge-health.json
    fi
  fi
else
  ko "API injoignable — $HEALTH_URL"
  if echo ",${SERVICES_CSV}," | grep -q ',api,'; then
    warn "Stack apps attendue — attendez le build ou: make logs-api"
  else
    warn "Mode infra (postgres/redis) — lancez make up-full ou make dev pour l'API"
  fi
fi
rm -f /tmp/zoneforge-health.json
echo ""

if [ "$NO_FOOTER" = "1" ]; then
  exit 0
fi

echo "── Accès ──"
echo "  Web : http://localhost:${WEB_PORT}"
echo "  API : ${API_URL}/api/docs"
echo "  Health : ${HEALTH_URL}"
echo ""
echo "── Surveillance ──"
echo "  make status-watch   statut en continu"
echo "  make logs           logs apps (api/worker/web)"
echo "  make logs-all       tous les services"
echo "  make logs-api|worker|web|db|redis"
echo ""

exit_code=0
if [ "$RUNNING" -lt "$EXPECTED" ]; then
  exit_code=1
fi
exit $exit_code
