# Sistema Inventario - Makefile
# Requisitos: Go 1.21+, Node 18+, PostgreSQL, goose, sqlc

.PHONY: run run-backend run-frontend test migrate-up migrate-down sqlc lint build db-create db-create-local help

# Variables (override con .env o export)
DATABASE_URL ?= postgres://inventario:inventario_secret@localhost:5434/inventario?sslmode=disable
API_PORT ?= 8080
# Usuario superusuario de PostgreSQL para db-create (solo si usas PostgreSQL local, no Docker)
PG_SUPERUSER ?= postgres

# Cargar .env si existe (para run-backend, seed, etc.)
ifneq (,$(wildcard .env))
include .env
export
endif

help:
	@echo "Targets: run, run-backend, run-frontend, test, migrate-up, migrate-down, sqlc, lint, build, db-create, seed"

# Levanta backend (requiere DB: docker-compose up -d)
run-backend:
	@if [ -f .env ]; then set -a && . .env && set +a; fi; \
	cd backend && go run ./cmd/api

# Levanta frontend en modo desarrollo
run-frontend:
	cd frontend && npm run dev

# Levanta ambos (backend en background)
run: run-backend

# Tests backend
test:
	cd backend && go test ./...

# Crear rol y base de datos en PostgreSQL local (ignora errores si ya existen).
# Usar solo si NO usas Docker. Si usas Docker: docker-compose up -d
db-create:
	-psql -h localhost -U $(PG_SUPERUSER) -c "CREATE ROLE inventario WITH LOGIN PASSWORD 'inventario_secret';"
	-psql -h localhost -U $(PG_SUPERUSER) -c "CREATE DATABASE inventario OWNER inventario;"
	@echo "Listo. Ejecuta: make migrate-up"

# Crear solo la base de datos "inventario" (como usuario postgres). Usa esto si vas a
# conectar con el usuario postgres en .env (DATABASE_URL=postgres://postgres:TU_PASSWORD@localhost:5432/inventario)
db-create-local:
	-psql -h localhost -U $(PG_SUPERUSER) -c "CREATE DATABASE inventario;"
	@echo "Listo. En .env pon DATABASE_URL=postgres://postgres:TU_PASSWORD@localhost:5432/inventario?sslmode=disable"
	@echo "Luego: make migrate-up"

# Migraciones: subir
migrate-up:
	cd backend && goose -dir migrations postgres "$(DATABASE_URL)" up

# Migraciones: bajar una versión
migrate-down:
	cd backend && goose -dir migrations postgres "$(DATABASE_URL)" down

# Generar código sqlc
sqlc:
	cd backend && sqlc generate

# Lint backend (golangci-lint)
lint:
	cd backend && golangci-lint run ./...

# Build backend binario
build:
	cd backend && go build -o bin/api ./cmd/api
	@echo "Binary: backend/bin/api"

# Build frontend
build-frontend:
	cd frontend && npm run build

# Crear primer usuario admin (variables: SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD)
seed:
	cd backend && go run ./cmd/seed
