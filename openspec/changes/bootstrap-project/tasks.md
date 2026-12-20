# Tasks

## 1. Estructura del repositorio

- [ ] 1.1 Crear el workspace pnpm con `apps/web`, `supabase/` y `e2e/` según `docs/02-arquitectura-y-datos.md`; verificar con `pnpm install` en un clon limpio
- [ ] 1.2 Configurar TypeScript, ESLint y Prettier; verificar que `pnpm typecheck` y `pnpm lint` pasan
- [ ] 1.3 Agregar Vitest con una prueba de humo y verificar que `pnpm test` pasa
- [ ] 1.4 Agregar Playwright con una prueba que abre la página de inicio; verificar que `pnpm e2e` pasa

## 2. Entorno local

- [ ] 2.1 Inicializar Supabase (`supabase init`) con `seed.sql` vacío; verificar que `supabase start` y `supabase db reset` terminan sin errores
- [ ] 2.2 Crear `.env.example` con todas las variables de `docs/02-arquitectura-y-datos.md`; verificar que no contiene valores reales

## 3. Integración continua

- [ ] 3.1 Crear el workflow de CI con typecheck, lint, test y build; verificar que corre en un pull request de prueba
- [ ] 3.2 Agregar gitleaks y `pnpm audit --prod` al CI; verificar que un secreto de prueba falla el pipeline
- [ ] 3.3 Configurar Dependabot o Renovate; verificar que el archivo de configuración es válido

## 4. Documentación

- [ ] 4.1 Escribir el README con requisitos (Node 20, pnpm, Docker, Supabase CLI) y los comandos de `CLAUDE.md`; verificar siguiendo el README desde cero
