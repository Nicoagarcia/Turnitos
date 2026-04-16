# TurnoFácil - Barbershop Booking SaaS

## Overview

A SaaS platform for booking appointments at barbershops and hair salons. Supports multi-branch barbershops with optional payment gateway integration.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/turnos) — serves at `/`
- **API framework**: Express 5 (artifacts/api-server) — serves at `/api`
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Fonts**: Playfair Display (headings) + Plus Jakarta Sans (body)

## Features

- **Client-facing booking flow**: Browse barbershops, select branch (auto-skip if only 1), choose service, pick date/time slot, confirm booking
- **Multi-branch support**: If a barbershop has multiple branches, customer selects; if only one, goes directly to booking
- **Optional payment gateway**: Each barbershop can have payment enabled/disabled; shows notice in booking confirmation
- **Admin panel**: Dashboard with stats, appointment management, barbershop/branch/service CRUD
- **Real-time availability**: Available time slots calculated from branch hours and existing bookings

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/turnos run dev` — run frontend locally

## Database Schema

- `barbershops` — shops with name, slug, payment settings
- `branches` — branch locations per barbershop with hours and slot duration
- `services` — services offered per branch with duration and price
- `appointments` — bookings with status (pending/confirmed/cancelled/completed) and payment status

## API Routes (under /api)

- `GET/POST /barbershops` — list/create shops
- `GET/PUT /barbershops/:id` — get/update shop
- `GET /barbershops/:id/branches` — list branches for a shop
- `POST /branches`, `GET/PUT/DELETE /branches/:id` — manage branches
- `GET /branches/:id/services` — list services for a branch
- `GET /branches/:id/availability?date=&serviceId=` — get available time slots
- `POST /services`, `PUT/DELETE /services/:id` — manage services
- `GET/POST /appointments` — list/create appointments
- `GET/PUT/DELETE /appointments/:id` — get/update/cancel appointment
- `GET /dashboard/stats?barbershopId=` — stats summary
- `GET /dashboard/upcoming?barbershopId=&limit=` — upcoming appointments

## Demo Data

- El Barbero Urbano (ID: 1) — 2 branches, payment enabled
- Don Raúl Peluquería (ID: 2) — 1 branch, no payment

## Owner Management Panel

Each barbershop owner accesses their panel at `/manage/:slug`. Protected by PIN authentication.

- `/manage/:slug` — Dashboard with today's stats and upcoming appointments (confirm/decline inline)
- `/manage/:slug/appointments` — All appointments with branch and status filters
- `/manage/:slug/services` — Manage services and prices per branch

### Auth
- Login: `/manage/:slug/login` — PIN entry screen
- Session stored in a server-side cookie (expires in 7 days)
- PIN configured per barbershop by super-admin
- Demo PINs: El Barbero Urbano = `1234`, Don Raúl = `5678`

### Payment per barbershop (configured in Admin)
- `mpLink` — Mercado Pago payment link shown to client at checkout
- `whatsappAlias` + `whatsappPhone` — Alias for transfer + WhatsApp to send proof
- `requirePaymentToBook` — If true, client must pay before booking is confirmed
- `paymentEnabled` — Whether to show any payment option at all

Examples:
- El Barbero Urbano: `/manage/el-barbero-urbano`
- Don Raúl: `/manage/don-raul`

## Frontend Pages

- `/` — Landing page / SaaS homepage
- `/book/:slug` — Barbershop page + optional branch selector
- `/book/:slug/:branchId` — Multi-step booking wizard
- `/booking-confirmation/:id` — Success page
- `/admin` — Admin dashboard
- `/admin/barbershops` — Barbershop management
- `/admin/barbershops/:id` — Barbershop detail
- `/admin/branches/:id` — Branch detail with services
- `/admin/appointments` — Appointment management
