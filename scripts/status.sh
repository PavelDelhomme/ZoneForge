#!/usr/bin/env bash
# Affiche l'état ZoneForge (Docker + apps locales en mode up-dev).
set -uo pipefail

COMPOSE_CMD="${COMPOSE_CMD:?COMPOSE_CMD requis}"
API_URL="${API_URL:-http://localhost:4000}"
WEB_PORT="${WEB_PORT:-3000}"
API_PORT="${API_PORT:-4000}"
LABEL="${STACK_LABEL:-ZoneForge}"
MODE_FILE="${STACK_MODE_FILE:-}"
MODE="$( [ -n "$MODE_FILE" ] && [ -f "$MODE_FILE" ] && cat "$MODE_FILE" || echo up )"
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
  # shellcheck disable=SC2086
  $COMPOSE_CMD "$@"
}

port_open() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | grep -qE ":${port}\\b"
    return
  fi
  curl -sf --max-time 1 "http://127.0.0.1:${port}" >/dev/null 2>&1
}

http_ok() {
  curl -sf --max-time 3 "$1" >/dev/null 2>&1
}

is_full_mode() {
  case "$MODE" in
    up-full|prod|upgrade-to-prod|up-preprod|preprod|upgrade-to-preprod) return 0 ;;
    *) return 1 ;;
  esac
}

is_hybrid_mode() {
  case "$MODE" in
    up-dev|upgrade-to-dev|up) return 0 ;;
    *) return 1 ;;
  esac
}

echo ""
echo -e "${CYAN}${LABEL} — statut${RESET}"
echo -e "${DIM}mode: ${MODE}${RESET}"
echo ""

# ── Docker ──
echo "── Conteneurs Docker ──"
if ! run_compose ps -a --format 'table {{.Service}}\t{{.Name}}\t{{.Status}}\t{{.Ports}}' 2>/dev/null; then
  ko "Impossible de lister les conteneurs"
else
  echo ""
fi

DOCKER_SERVICES=(postgres redis)
if is_full_mode; then
  DOCKER_SERVICES=(postgres redis api worker web)
fi

echo "── Services Docker ──"
DOCKER_UP=0
DOCKER_EXPECTED=${#DOCKER_SERVICES[@]}
for svc in "${DOCKER_SERVICES[@]}"; do
  state=$(run_compose ps -a "$svc" --format '{{.State}}' 2>/dev/null | head -1 || true)
  status=$(run_compose ps -a "$svc" --format '{{.Status}}' 2>/dev/null | head -1 || true)
  health=$(run_compose ps -a "$svc" --format '{{.Health}}' 2>/dev/null | head -1 || true)
  if [ -z "$state" ]; then
    ko "$svc — absent"
    continue
  fi
  if [ "$state" = "running" ]; then
    DOCKER_UP=$((DOCKER_UP + 1))
    extra=""
    [ -n "$health" ] && [ "$health" != " " ] && extra=" · health: $health"
    ok "$svc — $status$extra"
  else
    ko "$svc — $status (état: $state)"
  fi
done
echo -e "  → ${DOCKER_UP}/${DOCKER_EXPECTED} conteneurs up"
echo ""

# ── Apps locales (mode hybride up / up-dev) ──
if is_hybrid_mode; then
  echo "── Apps locales (make dev) ──"
  LOCAL_UP=0
  if port_open "$API_PORT" && http_ok "${API_URL%/}/api/health"; then
    ok "api — listening :${API_PORT} · health OK"
    LOCAL_UP=$((LOCAL_UP + 1))
  elif port_open "$API_PORT"; then
    warn "api — port :${API_PORT} ouvert mais /api/health KO"
  else
    ko "api — down (lance: make dev)"
  fi

  if port_open "$WEB_PORT"; then
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:${WEB_PORT}" || echo 000)
    if [ "$code" = "200" ] || [ "$code" = "304" ]; then
      ok "web — listening :${WEB_PORT} · HTTP $code"
      LOCAL_UP=$((LOCAL_UP + 1))
    else
      warn "web — port :${WEB_PORT} · HTTP $code"
      LOCAL_UP=$((LOCAL_UP + 1))
    fi
  else
    ko "web — down (lance: make dev)"
  fi

  # worker n'expose pas de port — on détecte un process nest/tsx worker si possible
  if pgrep -af 'apps/worker|@zoneforge/worker|zoneforge-worker' 2>/dev/null | grep -vq "pgrep"; then
    ok "worker — process local détecté"
    LOCAL_UP=$((LOCAL_UP + 1))
  else
    # si api+web up, worker est souvent dans le même pnpm -r
    if [ "$LOCAL_UP" -ge 2 ]; then
      warn "worker — non détecté explicitement (souvent lancé via make dev)"
    else
      ko "worker — down"
    fi
  fi
  echo -e "  → ${LOCAL_UP}/3 apps locales sondées"
  echo ""
fi

# ── API health (toujours) ──
echo "── API ──"
HEALTH_URL="${API_URL%/}/api/health"
if http_ok "$HEALTH_URL"; then
  ok "API joignable — $HEALTH_URL"
  if [ "$COMPACT" != "1" ]; then
    curl -sf --max-time 3 "$HEALTH_URL" | sed 's/^/    /' || true
  fi
else
  ko "API injoignable — $HEALTH_URL"
  if is_full_mode; then
    warn "Stack Docker : make logs-api  ou  attendez le démarrage"
  else
    warn "Mode hybride : make up && make dev"
  fi
fi
echo ""

if [ "$NO_FOOTER" = "1" ]; then
  # exit 0 si infra docker OK ; pour hybrid aussi si API up
  if is_full_mode; then
    [ "$DOCKER_UP" -eq "$DOCKER_EXPECTED" ] && http_ok "$HEALTH_URL"
  else
    [ "$DOCKER_UP" -ge 2 ] && http_ok "$HEALTH_URL"
  fi
  exit $?
fi

echo "── Accès ──"
echo "  Web     : http://localhost:${WEB_PORT}"
echo "  API     : ${API_URL}/api/docs"
echo "  Health  : ${HEALTH_URL}"
echo ""
echo "── Ops ──"
echo "  make status-watch   statut live"
if is_full_mode; then
  echo "  make logs           logs Docker ZoneForge (tous)"
  echo "  make logs-api       logs API seul"
else
  echo "  make logs           logs Docker infra (postgres/redis)"
  echo "  make dev            logs api/worker/web dans ce terminal"
  echo "  make up-full        stack 100% Docker (puis make logs)"
fi
echo ""

# Code sortie
exit_code=0
if [ "$DOCKER_UP" -lt 2 ]; then
  exit_code=1
fi
if ! http_ok "$HEALTH_URL"; then
  # en mode up (infra seule) API down est attendu — pas d'échec
  if is_hybrid_mode && [ "$MODE" = "up" ]; then
    :
  else
    exit_code=1
  fi
fi
exit $exit_code
