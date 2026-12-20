# Proposal

## Why

Todavía no hay código. Antes de construir funciones hace falta una base reproducible (repositorio, entorno local, integración continua y manejo de secretos) para que cada fase siguiente nazca con pruebas y no se pueda romper en silencio. Corresponde a la Fase 0 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Monorepo con pnpm: `apps/web` (Vite + React + TypeScript), `supabase/` (migraciones, funciones, pruebas, seed) y `e2e/` (Playwright).
- Scripts estándar: `dev`, `typecheck`, `lint`, `test`, `build`, `e2e`.
- Supabase local con la CLI, con `supabase/seed.sql` vacío.
- Pipeline de CI que corre typecheck, lint, pruebas y build en cada PR.
- `.env.example` y escaneo de secretos.

## Capabilities

### New Capabilities
- `project-foundation`: estructura del repositorio, entorno local reproducible, integración continua y manejo de secretos.

### Modified Capabilities

## Impact

Todo el repositorio. No hay datos, usuarios ni despliegues todavía. Establece las convenciones de `CLAUDE.md` y `docs/02-arquitectura-y-datos.md`.
