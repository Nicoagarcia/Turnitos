# TurnoFácil

SaaS de reservas de turnos para barberías y peluquerías. Multi-tenant por `slug`.

## Stack

- **Monorepo**: pnpm workspaces.
- **Frontend** (`artifacts/turnos`): React 19 + Vite + wouter + TanStack Query + Tailwind.
- **API** (`artifacts/api-server`): Express 5 + Drizzle + bcryptjs + connect-pg-simple + helmet.
- **DB** (`lib/db`): PostgreSQL 16 + Drizzle ORM.
- **Contrato** (`lib/api-spec`): OpenAPI + Orval (genera cliente React Query y esquemas Zod).

## Requisitos

- Node.js ≥ 20.6
- pnpm ≥ 10
- Docker + docker compose v2

## Quick start

```bash
# 1. Configurar variables de entorno
cp .env.example .env

# 2. Instalar dependencias
pnpm install

# 3. Generar SESSION_SECRET y contraseña del super-admin
pnpm gen-secrets

# 4. Levantar todo (postgres + migraciones + seed + api + front)
pnpm dev
```

- Frontend en `http://localhost:8081`
- API en `http://localhost:8080/api`
- Postgres en `localhost:5433`

## Rutas principales

| URL | Quién | Qué hace |
|---|---|---|
| `/` | Público | Landing, lista de barberías demo |
| `/book/:slug` | Público | Selección de sucursal |
| `/book/:slug/:branchId` | Público | Flujo de booking |
| `/booking-confirmation/:id` | Público | Confirmación de turno |
| `/manage/:slug/login` | Owner | Login con PIN |
| `/manage/:slug` | Owner | Dashboard de la barbería |
| `/admin/login` | Super-admin | Login con usuario+password |
| `/admin` | Super-admin | Panel de administración |

### Credenciales demo (seed)

- **El Barbero Urbano** (`el-barbero-urbano`) — PIN `1234`
- **Don Raúl Peluquería** (`don-raul`) — PIN `5678`
- **Super-admin** — usuario y password que elegiste en `pnpm gen-secrets` (default user: `admin`)

## Modelo de auth

| Rol | Claim de sesión | Autenticación |
|---|---|---|
| Público | — | — |
| Owner | `session.owners[slug] = true` | `POST /api/manage/auth` con slug + PIN bcrypt |
| Super-admin | `session.superAdmin = true` | `POST /api/admin/auth` con user + password bcrypt |

Las sesiones se guardan en Postgres (`connect-pg-simple`) y persisten reinicios.

Las rutas mutables del API verifican ownership mediante helpers (`assertBarbershopAccess`, `assertBranchAccess`, `assertServiceAccess`) — un owner sólo puede tocar datos de su propia barbería.

## Comandos útiles

```bash
pnpm dev             # docker + migraciones + seed + api + front
pnpm dev:api         # sólo API
pnpm dev:web         # sólo frontend
pnpm bootstrap       # docker + migraciones + seed (sin levantar api/web)
pnpm db:up           # levantar postgres
pnpm db:down         # apagar postgres
pnpm db:push         # aplicar schema drizzle
pnpm db:seed         # sembrar datos demo (idempotente)
pnpm codegen         # regenerar cliente API desde openapi.yaml
pnpm typecheck       # typecheck de todo el workspace
pnpm build           # typecheck + build de todos los paquetes
pnpm gen-secrets     # regenerar SESSION_SECRET o contraseña admin
```

## Variables de entorno

Ver `.env.example`. Las principales:

- `DATABASE_URL` — connection string de Postgres. Default matchea `docker-compose.yml`.
- `SESSION_SECRET` — secret de cookies (generado por `pnpm gen-secrets`).
- `API_PORT` / `FRONT_PORT` — puertos para dev.
- `BASE_PATH` — base path del frontend (default `/`).
- `SUPER_ADMIN_USER` / `SUPER_ADMIN_PASSWORD_HASH` — credenciales del panel admin (hash bcrypt).

## Estructura

```
artifacts/
  api-server/      # Express API
  turnos/          # Frontend React
lib/
  db/              # Drizzle schema + seed
  api-spec/        # OpenAPI + Orval config
  api-zod/         # Schemas Zod generados
  api-client-react/# Hooks React Query generados
scripts/           # Utilidades (gen-secrets, etc.)
docker-compose.yml # Postgres local
```

## Limitaciones conocidas (no entran en este MVP)

- **Sin signup público**: las barberías las crea el super-admin desde `/admin`.
- **Sin billing/suscripciones**.
- **Sin emails transaccionales** ni WhatsApp automatizado.
- **Sin tests automatizados** (pendiente vitest + supertest).
- **i18n mixto** entre español e inglés en algunas vistas.
