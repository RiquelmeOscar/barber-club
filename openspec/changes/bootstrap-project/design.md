# Design

## Context

Repositorio vacío. La estructura objetivo y el stack están en `docs/02-arquitectura-y-datos.md`. Hay un prototipo de una sola página en `docs/reference/referencia-prototipo.html` que sirve de referencia visual y de comportamiento, no de base de código.

## Goals / Non-Goals

**Goals:**
- Que `pnpm install && pnpm test && pnpm build` funcione en un clon limpio.
- Que la base de datos local se levante y se reinicie con un solo comando.
- Que ninguna fase futura pueda mezclarse con pruebas en rojo.

**Non-Goals:**
- No se implementa ninguna función de negocio.
- No se crean cuentas ni proyectos en servicios externos.
- No se configura despliegue (queda para `deploy-and-pilot`).

## Decisions

- **pnpm workspaces y Node 20:** instalaciones rápidas y reproducibles. Alternativa descartada: npm workspaces, por falta de `--frozen-lockfile` equivalente igual de estricto.
- **Vite + React + TypeScript:** arranque rápido y bundle liviano para celulares de gama media. Alternativa: Next.js, descartada porque no se necesita render en servidor.
- **Vitest para unitarias y Playwright para e2e:** misma familia de herramientas que Vite. Los tests de base de datos usan pgTAP vía la CLI de Supabase.
- **CI en GitHub Actions** con los pasos de `docs/06-plan-de-pruebas.md`. Si el repo vive en otro proveedor, se traduce el mismo orden de pasos.
- **gitleaks** en CI para impedir secretos en el repo.

## Risks / Trade-offs

- [Docker no disponible en la máquina del desarrollador] → documentar el requisito en el README y permitir correr solo las pruebas que no lo necesitan.
- [Dependencias desactualizadas] → habilitar Dependabot o Renovate desde el inicio.
