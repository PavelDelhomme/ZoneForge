COMPOSE ?= $(shell docker compose version >/dev/null 2>&1 && echo "docker compose" || echo "docker-compose")
COMPOSE_DEV := $(COMPOSE) --env-file .env -f infra/docker/docker-compose.dev.yml
COMPOSE_PROD := $(COMPOSE) --env-file .env -f infra/docker/docker-compose.prod.yml

.PHONY: help install env up down logs db-migrate db-seed dev build test lint typecheck bootstrap

help:
	@echo "ZoneForge targets:"
	@echo "  make bootstrap   - env + deps + infra + migrate + seed"
	@echo "  make install     - pnpm install"
	@echo "  make up / down   - start/stop postgres+redis (dev)"
	@echo "  make dev         - run api + worker + web"
	@echo "  make db-migrate  - prisma migrate"
	@echo "  make db-seed     - seed admin + templates"
	@echo "  make test        - unit tests"
	@echo "  make email-recap - send project recap email (EMAIL_* in .env)"
	@echo "  make prod-up     - docker compose prod stack"

bootstrap: env install up
	@echo "Waiting for postgres..."
	@sleep 3
	@$(MAKE) db-migrate
	@$(MAKE) db-seed
	@echo "Ready. Run: make dev"

env:
	@test -f .env || cp .env.example .env
	@ln -sfn ../../.env apps/api/.env
	@echo ".env ready"

install:
	pnpm install
	pnpm --filter @zoneforge/types build
	pnpm --filter @zoneforge/api prisma:generate

up:
	$(COMPOSE_DEV) up -d

down:
	$(COMPOSE_DEV) down

logs:
	$(COMPOSE_DEV) logs -f

db-migrate:
	pnpm --filter @zoneforge/api exec prisma migrate dev --name init --skip-seed || \
	pnpm --filter @zoneforge/api exec prisma db push

db-seed:
	pnpm --filter @zoneforge/api prisma:seed

dev:
	pnpm dev

build:
	pnpm build

test:
	pnpm test

lint:
	pnpm lint

typecheck:
	pnpm typecheck

email-recap:
	pnpm email:recap

prod-up:
	$(COMPOSE_PROD) up -d --build

prod-down:
	$(COMPOSE_PROD) down
