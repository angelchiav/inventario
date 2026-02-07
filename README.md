# Sistema de Inventario Empresarial

Sistema web para la gestión de inventario, compras, ventas, usuarios y reportes financieros. Diseñado para consistencia de datos, trazabilidad, mantenibilidad y escalabilidad.

## Arquitectura general

- **Backend**: Go con arquitectura hexagonal (ports & adapters), chi, PostgreSQL, goose (migraciones), sqlc (queries tipadas).
- **Frontend**: Next.js 14 (App Router) con TypeScript, Tailwind CSS, React Query.
- **Base de datos**: PostgreSQL con modelo relacional normalizado, índices para reportes y auditoría.

Flujo general: el usuario inicia sesión (JWT), accede al dashboard y a los módulos (productos, proveedores, órdenes de compra, ventas, gastos, reportes). Las operaciones que modifican stock (confirmar orden, venta, cancelar orden) se ejecutan en transacciones ACID. Ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Stack tecnológico

| Componente | Tecnología |
|------------|------------|
| Backend   | Go 1.21+, chi, JWT, zerolog, pgx |
| Base de datos | PostgreSQL 16 |
| Migraciones | goose |
| Queries tipadas | sqlc |
| Frontend | Next.js 14, React 18, TypeScript, Tailwind, TanStack Query |

## Requisitos

- Go 1.21+
- Node.js 18+
- PostgreSQL 16 (o Docker)
- Make
- [goose](https://github.com/pressly/goose) y [sqlc](https://sqlc.dev/) instalados (para migraciones y generación de código)

## Instalación paso a paso

1. Clonar el repositorio y entrar en el directorio del proyecto.

2. Crear archivo de entorno:
   ```bash
   cp .env.example .env
   ```
   Ajustar `DATABASE_URL`, `JWT_SECRET` y opcionalmente `API_PORT` y `NEXT_PUBLIC_API_URL`.

3. Levantar PostgreSQL y crear usuario/base de datos:
   - **Opción A (recomendada)**: Con Docker, el usuario y la base se crean solos:
     ```bash
     docker-compose up -d
     ```
   - **Opción B**: Si usas PostgreSQL local, crea el rol y la base de datos (como superusuario, p. ej. `postgres`):
     ```bash
     psql -U postgres -c "CREATE ROLE inventario WITH LOGIN PASSWORD 'inventario_secret';"
     psql -U postgres -c "CREATE DATABASE inventario OWNER inventario;"
     ```
     Ajusta usuario y contraseña si usas otros en `.env` (`DATABASE_URL`).

4. Aplicar migraciones:
   ```bash
   make migrate-up
   ```

5. Generar código sqlc (si se modifican queries):
   ```bash
   make sqlc
   ```

6. Instalar dependencias del backend (si hace falta):
   ```bash
   cd backend && go mod tidy
   ```

7. Levantar el backend:
   ```bash
   make run-backend
   ```
   O desde el directorio del proyecto: `cd backend && go run ./cmd/api`

8. En otra terminal, instalar dependencias del frontend y levantar el frontend:
   ```bash
   cd frontend && npm install && npm run dev
   ```

9. Crear el primer usuario admin (opcional):
   ```bash
   cd backend && SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD=changeme go run ./cmd/seed
   ```
   Cambie el email y la contraseña en producción.

10. Abrir el frontend en `http://localhost:3000` e iniciar sesión con el usuario creado en el paso 9.

## Uso del Makefile

| Comando | Descripción |
|---------|-------------|
| `make run-backend` | Levanta el API (requiere DB activa) |
| `make run-frontend` | Levanta el frontend en modo desarrollo |
| `make test` | Ejecuta tests del backend |
| `make migrate-up` | Aplica migraciones (sube) |
| `make migrate-down` | Revierte una migración |
| `make sqlc` | Genera código Go desde queries sqlc |
| `make lint` | Ejecuta golangci-lint en el backend |
| `make build` | Compila el binario del backend en `backend/bin/api` |
| `make build-frontend` | Build de producción del frontend |

Variables de entorno usadas por el Makefile: `DATABASE_URL` (para migrate-up/migrate-down).

## Flujo general del sistema

1. **Login**: POST `/api/v1/login` con email y contraseña; respuesta con token JWT y datos del usuario (incl. rol).
2. **Dashboard**: El frontend muestra resumen y alertas de stock bajo; enlaces a productos, órdenes, ventas, reportes.
3. **Productos**: CRUD; consulta de stock actual y historial de movimientos (auditoría).
4. **Proveedores**: CRUD de proveedores.
5. **Órdenes de compra**: Crear orden en borrador, añadir ítems, confirmar (impacto en stock en transacción), recibir, o cancelar (reversión de stock si estaba confirmada).
6. **Ventas**: Registrar venta con ítems; el stock se descuenta en transacción.
7. **Gastos**: CRUD de gastos (arriendos, sueldos, proveedores, varios) para reportes.
8. **Reportes**: Compras/ventas/gastos por periodo, productos más vendidos, stock bajo, evolución mensual.
9. **Usuarios** (solo admin): CRUD de usuarios y roles.

## Documentación adicional

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – Arquitectura técnica, flujo de datos, transacciones.
- [docs/API.md](docs/API.md) – Endpoints, métodos, payloads y códigos de error.
- [docs/DATABASE.md](docs/DATABASE.md) – Tablas, relaciones e índices.
- [docs/DECISIONS.md](docs/DECISIONS.md) – Decisiones técnicas (ADRs).
