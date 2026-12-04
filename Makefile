.PHONY: dev docker-up api ui

WEB := src/webboard-web

# Docker Desktop on macOS doesn't always put `docker` on PATH.
DOCKER := $(or $(shell command -v docker),/Applications/Docker.app/Contents/Resources/bin/docker)

# Everything in order: DB (waits until healthy) → API + UI side by side. Ctrl+C stops both.
dev: docker-up
	$(MAKE) -j2 api ui

# First run only: default dev password from .env.example. To use another one, edit .env
# before the first `make docker-up` — Postgres keeps the password its volume was created with.
.env:
	cp .env.example .env

# 1. PostgreSQL 17 (compose.yaml).
docker-up: .env
	$(DOCKER) compose up -d --wait db

# 2. ASP.NET Core API on http://localhost:5001 — applies pending migrations first.
#    Connection string is built from .env (same DB as docker-up) and overrides user-secrets.
api: .env
	dotnet tool restore
	@set -a; . ./.env; \
	export ConnectionStrings__Webboard="Host=localhost;Port=$${POSTGRES_PORT:-5432};Database=webboard;Username=webboard;Password=$$POSTGRES_PASSWORD"; \
	set -x; \
	dotnet ef database update --project src/Webboard.DataAccess --startup-project src/Webboard.Api && \
	dotnet run --project src/Webboard.Api --launch-profile http

# 3. React + Vite on http://localhost:5173 (proxies /api to the API).
ui: $(WEB)/node_modules
	npm run dev --prefix $(WEB)

# Reinstall only when the lockfile changes.
$(WEB)/node_modules: $(WEB)/package-lock.json
	npm ci --prefix $(WEB)
	@touch $@
