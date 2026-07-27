# ============================================================================
# ZoneForge — Makefile (style JobbingTrack / MailWorker)
# ============================================================================
# make help | make init | make up | make up-full | make status | make logs …
# ============================================================================

.DEFAULT_GOAL := help
SHELL := /bin/bash

ROOT_DIR := $(shell pwd)
export ROOT_DIR

COMPOSE ?= $(shell docker compose version >/dev/null 2>&1 && echo "docker compose" || echo "docker-compose")
ENV_FILE ?= .env
MODE_FILE := $(ROOT_DIR)/.zoneforge-stack-mode
RESOLVE := $(ROOT_DIR)/scripts/resolve-stack.sh

COMPOSE_DEV := $(COMPOSE) --env-file $(ENV_FILE) -f infra/docker/docker-compose.dev.yml
COMPOSE_FULL := $(COMPOSE) --env-file $(ENV_FILE) -f infra/docker/docker-compose.prod.yml
COMPOSE_PREPROD := $(COMPOSE) --env-file $(ENV_FILE) -f infra/docker/docker-compose.preprod.yml

API_PORT ?= 4000
WEB_PORT ?= 3000
API_URL ?= http://localhost:$(API_PORT)
STATUS_INTERVAL ?= 4
LOG_TAIL ?= 100
LOG_WAIT ?= 2

STATUS_SH := $(ROOT_DIR)/scripts/status.sh
STATUS_WATCH_SH := $(ROOT_DIR)/scripts/status-watch.sh
LOGS_SH := $(ROOT_DIR)/scripts/logs-follow.sh

CYAN := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RESET := \033[0m

COMPOSE_ACTIVE = $(shell ENV_FILE=$(ENV_FILE) bash $(RESOLVE) compose)
EXPECTED_SERVICES = $(shell bash $(RESOLVE) services)
STACK_LABEL = $(shell bash $(RESOLVE) label)
STACK_MODE = $(shell bash $(RESOLVE) mode)

set-mode = @printf '%s\n' '$(1)' > "$(MODE_FILE)"

.PHONY: help env env-check install init bootstrap \
	up up-full up-dev up-preprod down down-full down-preprod stop restart \
	upgrade-to-prod upgrade-to-dev upgrade-to-preprod \
	ps status status-watch \
	logs logs-all logs-api logs-worker logs-web logs-db logs-redis logs-tail \
	db-migrate db-seed db-reset \
	dev build test lint typecheck \
	email-recap fresh-start start \
	prod-up prod-down

# ═══════════════════════════════════════════════════════════
# AIDE
# ═══════════════════════════════════════════════════════════

help: ## Afficher cette aide
	@chmod +x $(RESOLVE) $(STATUS_SH) $(STATUS_WATCH_SH) $(LOGS_SH) 2>/dev/null || true
	@echo ""
	@echo -e "$(CYAN)ZoneForge$(RESET) — commandes (style JobbingTrack)"
	@echo ""
	@grep -E '^[a-zA-Z0-9_-]+:.*?##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-22s$(RESET) %s\n", $$1, $$2}'
	@echo ""
	@echo -e "  Mode actuel : $(YELLOW)$(STACK_MODE)$(RESET)"
	@echo ""

# ═══════════════════════════════════════════════════════════
# ENV / INIT
# ═══════════════════════════════════════════════════════════

env: ## Créer .env depuis .env.example + lien apps/api
	@test -f $(ENV_FILE) || cp .env.example $(ENV_FILE)
	@ln -sfn ../../.env apps/api/.env
	@chmod +x scripts/*.sh scripts/*.mjs 2>/dev/null || true
	@echo "✅ $(ENV_FILE) prêt"

env-check: ## Vérifier que .env existe
	@test -f $(ENV_FILE) || (echo "❌ $(ENV_FILE) absent — lancez: make env" && exit 1)

install: env-check ## pnpm install + generate Prisma
	pnpm install
	pnpm --filter @zoneforge/types build
	pnpm --filter @zoneforge/api prisma:generate

init: ## Première install : env + deps + infra + migrate + seed
	@$(MAKE) env
	@$(MAKE) install
	@$(MAKE) up
	@echo "⏳ Attente Postgres…"
	@sleep 4
	@$(MAKE) db-migrate
	@$(MAKE) db-seed
	@$(call set-mode,up)
	@echo ""
	@echo "✅ init OK. Ensuite :"
	@echo "   make dev          # apps en local (api/worker/web)"
	@echo "   make up-full      # stack Docker complète"
	@echo "   make status"

bootstrap: init ## Alias de init

# ═══════════════════════════════════════════════════════════
# DÉMARRAGE / ARRÊT
# ═══════════════════════════════════════════════════════════

up: env-check ## Infra essentielle (postgres + redis)
	@echo "🚀 ZoneForge up — postgres + redis"
	$(COMPOSE_DEV) up -d
	@$(call set-mode,up)
	@echo "✅ Infra up. Apps locales : make dev  |  stack complète : make up-full"
	@$(MAKE) status

up-full: env-check ## Toute la stack Docker détachée (puis make logs à part)
	@echo "🚀 ZoneForge up-full — stack Docker complète (détachée)"
	@if ss -ltn 2>/dev/null | grep -qE ':$(API_PORT)\\b' || ss -ltn 2>/dev/null | grep -qE ':$(WEB_PORT)\\b'; then \
	  echo "⚠️  Ports $(API_PORT)/$(WEB_PORT) déjà utilisés (souvent make dev)."; \
	  echo "   Stoppe make dev (Ctrl+C) puis relance: make up-full"; \
	  exit 1; \
	fi
	@$(MAKE) down >/dev/null 2>&1 || true
	@$(MAKE) down-preprod >/dev/null 2>&1 || true
	@echo "📦 Build + démarrage (-d, sans follow logs)…"
	$(COMPOSE_FULL) up -d --build
	@$(call set-mode,up-full)
	@echo "⏳ Attente health Postgres/Redis…"
	@for i in 1 2 3 4 5 6 7 8 9 10 11 12; do \
	  pg=$$($(COMPOSE_FULL) ps postgres --format '{{.Health}}' 2>/dev/null | head -1); \
	  rd=$$($(COMPOSE_FULL) ps redis --format '{{.Health}}' 2>/dev/null | head -1); \
	  if [ "$$pg" = "healthy" ] && [ "$$rd" = "healthy" ]; then break; fi; \
	  sleep 2; \
	done
	@echo "🌱 Seed templates/admin (best-effort)…"
	@$(COMPOSE_FULL) exec -T api sh -c 'pnpm prisma:seed' 2>/dev/null || true
	@echo "⏳ Attente API…"
	@for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do \
	  if curl -sf --max-time 2 http://localhost:$(API_PORT)/api/health >/dev/null; then break; fi; \
	  sleep 2; \
	done
	@$(MAKE) status
	@echo ""
	@echo "✅ up-full détaché — les logs ne s'affichent PAS ici."
	@echo "   Autre terminal :  make logs"
	@echo "   Statut live   :  make status-watch"
	@echo "   UI            :  http://localhost:$(WEB_PORT)"
	@echo "   API docs      :  http://localhost:$(API_PORT)/api/docs"

up-dev: env-check ## Infra Docker + migrate/seed + prêt pour make dev (hybride)
	@echo "🚀 ZoneForge up-dev"
	@$(MAKE) up
	@$(MAKE) install
	@$(MAKE) db-migrate
	@$(MAKE) db-seed
	@$(call set-mode,up-dev)
	@echo ""
	@echo "✅ up-dev OK. Lance maintenant : make dev"
	@echo "   UI http://localhost:3000 · API http://localhost:4000/api/docs"

up-preprod: env-check ## Stack préprod Docker (images buildées, project dédié)
	@echo "🚀 ZoneForge up-preprod"
	@$(MAKE) down-full >/dev/null 2>&1 || true
	@$(MAKE) down >/dev/null 2>&1 || true
	$(COMPOSE_PREPROD) up -d --build
	@$(call set-mode,up-preprod)
	@sleep 5
	@$(MAKE) status

down: env-check ## Arrêter TOUT ZoneForge Docker (zoneforge-* + stacks compose)
	@echo "🛑 ZoneForge down — arrêt de toutes les stacks / conteneurs zoneforge-*"
	@$(COMPOSE_FULL) down --remove-orphans 2>/dev/null || true
	@$(COMPOSE_PREPROD) down --remove-orphans 2>/dev/null || true
	@$(COMPOSE_DEV) down --remove-orphans 2>/dev/null || true
	@# Filet de sécurité : tout conteneur/projet nommé zoneforge*
	@ids=$$(docker ps -aq --filter 'name=zoneforge' 2>/dev/null || true); \
	if [ -n "$$ids" ]; then \
	  echo "🧹 Conteneurs restants zoneforge-* → stop + rm"; \
	  docker stop $$ids 2>/dev/null || true; \
	  docker rm $$ids 2>/dev/null || true; \
	fi
	@# Projets compose dont le nom commence par zoneforge
	@docker compose ls -a --format json 2>/dev/null | \
	  python3 -c 'import sys,json; data=sys.stdin.read().strip(); \
projects=json.loads(data) if data else []; \
[print(p.get("Name","")) for p in (projects if isinstance(projects,list) else [projects]) if str(p.get("Name","")).startswith("zoneforge")]' 2>/dev/null | \
	  while read -r proj; do \
	    [ -z "$$proj" ] && continue; \
	    echo "🧹 compose project $$proj → down"; \
	    docker compose -p "$$proj" down --remove-orphans 2>/dev/null || true; \
	  done || true
	@printf '%s\n' down > "$(MODE_FILE)"
	@left=$$(docker ps -aq --filter 'name=zoneforge' 2>/dev/null | wc -l | tr -d ' '); \
	if [ "$$left" = "0" ]; then \
	  echo "✅ Aucun conteneur zoneforge-* restant"; \
	else \
	  echo "⚠️  Il reste $$left conteneur(s) zoneforge-* :"; \
	  docker ps -a --filter 'name=zoneforge' --format 'table {{.Names}}\t{{.Status}}'; \
	fi

down-full: down ## Alias de down (tout arrêter)

down-preprod: down ## Alias de down (tout arrêter)

stop: down ## Alias de down — arrête tout ZoneForge Docker

restart: env-check ## Redémarrer la stack active
	@echo "🔄 restart mode=$(STACK_MODE)"
	@$(COMPOSE_ACTIVE) restart
	@$(MAKE) status

# ═══════════════════════════════════════════════════════════
# SWITCH D'ENVIRONNEMENT
# ═══════════════════════════════════════════════════════════

upgrade-to-prod: ## Passer en stack prod Docker (down autres + up-full)
	@echo "⬆️  upgrade-to-prod"
	@$(MAKE) down >/dev/null 2>&1 || true
	@$(MAKE) down-preprod >/dev/null 2>&1 || true
	@$(MAKE) up-full
	@$(call set-mode,upgrade-to-prod)
	@echo "✅ mode prod/full actif"

upgrade-to-dev: ## Revenir en mode infra + apps locales
	@echo "⬇️  upgrade-to-dev"
	@$(MAKE) down-full >/dev/null 2>&1 || true
	@$(MAKE) down-preprod >/dev/null 2>&1 || true
	@$(MAKE) up-dev
	@$(call set-mode,upgrade-to-dev)
	@echo "✅ mode dev (infra) — lance make dev"

upgrade-to-preprod: ## Passer en préprod Docker
	@echo "⬆️  upgrade-to-preprod"
	@$(MAKE) down >/dev/null 2>&1 || true
	@$(MAKE) down-full >/dev/null 2>&1 || true
	@$(MAKE) up-preprod
	@$(call set-mode,upgrade-to-preprod)

start: up-full ## Alias de up-full

fresh-start: ## down + build + up-full + status
	@$(MAKE) stop || true
	@$(MAKE) build
	@$(MAKE) up-full

# ═══════════════════════════════════════════════════════════
# STATUS / LOGS
# ═══════════════════════════════════════════════════════════

ps: env-check ## Liste brute des conteneurs (stack active)
	@$(COMPOSE_ACTIVE) ps -a

status: env-check ## Statut détaillé (conteneurs, health, API, apps locales)
	@chmod +x $(RESOLVE) $(STATUS_SH) 2>/dev/null || true
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' API_URL='$(API_URL)' WEB_PORT='$(WEB_PORT)' API_PORT='$(API_PORT)' \
		STACK_LABEL='$(STACK_LABEL)' STACK_MODE_FILE='$(MODE_FILE)' \
		EXPECTED_SERVICES='$(EXPECTED_SERVICES)' \
		bash $(STATUS_SH) || true

status-watch: env-check ## Statut en continu style JobbingTrack (ALTSCREEN=1)
	@chmod +x $(RESOLVE) $(STATUS_WATCH_SH) $(STATUS_SH) 2>/dev/null || true
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' API_URL='$(API_URL)' WEB_PORT='$(WEB_PORT)' API_PORT='$(API_PORT)' \
		STACK_LABEL='$(STACK_LABEL)' STACK_MODE_FILE='$(MODE_FILE)' \
		EXPECTED_SERVICES='$(EXPECTED_SERVICES)' STATUS_INTERVAL='$(STATUS_INTERVAL)' \
		ALTSCREEN='$${ALTSCREEN:-1}' \
		bash $(STATUS_WATCH_SH)

logs: env-check ## Logs live ZoneForge (reconnexion auto) — autre terminal après up-full
	@chmod +x $(LOGS_SH) $(RESOLVE) 2>/dev/null || true
	@mode=$$(bash $(RESOLVE) mode); \
	if [ "$$mode" = "up-full" ] || [ "$$mode" = "upgrade-to-prod" ] || [ "$$mode" = "prod" ] || [ "$$mode" = "up-preprod" ] || [ "$$mode" = "upgrade-to-preprod" ] || [ "$$mode" = "preprod" ]; then \
	  services=''; \
	  echo "📋 Logs Docker ZoneForge (tous les services) — Ctrl+C pour quitter"; \
	else \
	  services='postgres redis'; \
	  echo "📋 Logs infra Docker (postgres/redis) — apps locales = terminal make dev"; \
	fi; \
	COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES="$$services" LOG_TAIL='$(LOG_TAIL)' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-all: env-check ## Logs live tous les services
	@chmod +x $(LOGS_SH) 2>/dev/null || true
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='' LOG_TAIL='$(LOG_TAIL)' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-api: env-check ## Logs API
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='api' LOG_TAIL='$(LOG_TAIL)' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-worker: env-check ## Logs worker
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='worker' LOG_TAIL='$(LOG_TAIL)' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-web: env-check ## Logs web
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='web' LOG_TAIL='$(LOG_TAIL)' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-db: env-check ## Logs Postgres
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='postgres' LOG_TAIL='50' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-redis: env-check ## Logs Redis
	@COMPOSE_CMD='$(COMPOSE_ACTIVE)' LOG_SERVICES='redis' LOG_TAIL='50' \
		LOG_WAIT='$(LOG_WAIT)' STACK_LABEL='$(STACK_LABEL)' bash $(LOGS_SH)

logs-tail: env-check ## Dernières lignes puis sortie (LINES=200)
	@N=$${LINES:-200}; $(COMPOSE_ACTIVE) logs -t --tail=$$N

# ═══════════════════════════════════════════════════════════
# DB / APPS LOCALES
# ═══════════════════════════════════════════════════════════

db-migrate: env-check ## Prisma db push / migrate
	pnpm --filter @zoneforge/api exec prisma db push

db-seed: env-check ## Seed admin + templates
	pnpm --filter @zoneforge/api prisma:seed

db-reset: env-check ## Reset DB (push + seed)
	pnpm --filter @zoneforge/api exec prisma db push --force-reset
	@$(MAKE) db-seed

dev: env-check ## Lancer api + worker + web en local (besoin make up)
	pnpm dev

build: ## Build packages + apps
	pnpm build

test: ## Tests monorepo
	pnpm test

lint: ## Lint
	pnpm lint

typecheck: ## Typecheck
	pnpm typecheck

email-recap: ## Envoyer le récapitulatif par email (EMAIL_* dans .env)
	pnpm email:recap

# Compat anciennes cibles
prod-up: up-full ## Alias de up-full
prod-down: down-full ## Alias de down-full
