#!/usr/bin/env bash
# Resolve active compose command / expected services / label from .zoneforge-stack-mode
# Usage: scripts/resolve-stack.sh compose|services|label
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE_FILE="${ROOT_DIR}/.zoneforge-stack-mode"
MODE="$(cat "$MODE_FILE" 2>/dev/null || echo up)"
ENV_FILE="${ENV_FILE:-.env}"

COMPOSE_BIN="docker compose"
if ! docker compose version >/dev/null 2>&1; then
  COMPOSE_BIN="docker-compose"
fi

COMPOSE_DEV="$COMPOSE_BIN --env-file $ENV_FILE -f infra/docker/docker-compose.dev.yml"
COMPOSE_FULL="$COMPOSE_BIN --env-file $ENV_FILE -f infra/docker/docker-compose.prod.yml"
COMPOSE_PREPROD="$COMPOSE_BIN --env-file $ENV_FILE -f infra/docker/docker-compose.preprod.yml"

what="${1:-compose}"

case "$MODE" in
  up-full|prod|upgrade-to-prod)
    compose="$COMPOSE_FULL"
    services="postgres,redis,api,worker,web"
    label="ZoneForge full/prod"
    ;;
  up-preprod|preprod|upgrade-to-preprod)
    compose="$COMPOSE_PREPROD"
    services="postgres,redis,api,worker,web"
    label="ZoneForge preprod"
    ;;
  up-dev|upgrade-to-dev)
    compose="$COMPOSE_DEV"
    services="postgres,redis"
    label="ZoneForge up-dev infra"
    ;;
  *)
    compose="$COMPOSE_DEV"
    services="postgres,redis"
    label="ZoneForge infra"
    ;;
esac

case "$what" in
  compose) echo "$compose" ;;
  services) echo "$services" ;;
  label) echo "$label" ;;
  mode) echo "$MODE" ;;
  *) echo "usage: $0 compose|services|label|mode" >&2; exit 1 ;;
esac
