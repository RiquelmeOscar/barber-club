# Barber Club

Sistema de fidelización para barberías: cada corte y cada amigo invitado suma puntos, y cada barbería decide si ofrece premios (corte gratis, descuento). Los clientes se identifican con su teléfono, ven sus puntos escaneando un QR y cada barbería deja una tarjeta plastificada con el QR, reglas y precios.

Hay una primera versión funcional para todos los perfiles, **solo para uso local**: no usa Docker ni Supabase, no envía emails y solo responde en esta computadora.

## Usar la versión local

Hacé doble clic en `iniciar.cmd` y abrí <http://127.0.0.1:5173>. Para detenerla, cerrá esa ventana.

En otra computadora hacen falta Node 22.18 o superior y pnpm (`npm install -g pnpm@10`). En esta están en `D:\tools\node`, fuera del PATH. Para usar los comandos desde una terminal:

```powershell
$env:Path = "D:\tools\node;$env:Path"
```

| Comando | Para qué |
|---|---|
| `pnpm dev` | Iniciar la aplicación |
| `pnpm db:reset` | **Borra los datos locales** y carga los de ejemplo (primero detené la aplicación) |
| `pnpm test` | Pruebas de base de datos (pgTAP), reglas, API y tarjeta |
| `pnpm e2e` | Recorridos en el navegador (Playwright) sobre la demo: cada prueba arranca con los datos de ejemplo y no toca tu base local. La primera vez: `pnpm exec playwright install chromium` |
| `pnpm typecheck`, `pnpm lint`, `pnpm build` | Controles y compilación |

### Demo pública (GitHub Pages)

<https://riquelmeoscar.github.io/barber-club/> es la misma aplicación con los datos de ejemplo, pero la base de datos corre dentro del navegador de cada visitante (PGlite en un worker): lo que cambia una persona queda solo en su navegador y nadie ve los datos de otro. Es pública: cualquiera con el link puede entrar. No cargues datos reales.

Se publica sola con cada push a `main` (`.github/workflows/pages.yml`), después de pasar tipos, lint y pruebas. Para armarla en esta computadora: `pnpm --filter @barber/web build:demo` y `pnpm --filter @barber/web exec vite preview --mode demo`. Su configuración está en `.env.demo`.

### Perfiles de prueba

La página de inicio de la demo (y de la versión local) trae el campo del email para entrar y, debajo, **Cómo probar la demo**: los datos de cada perfil para copiarlos en ese campo, sin contraseña, y qué probar con cada uno. La misma guía aparece debajo del formulario de Entrar. Arriba de cada perfil hay una franja «Demo» con el único **Cerrar sesión**, que vuelve a la guía; en el cliente, además, olvida el teléfono. La guía trae un QR de la página del cliente para escanearlo con el celular (en la demo pública, ese celular arranca con los datos de ejemplo).

| Perfil | Usuario | Qué puede hacer |
|---|---|---|
| Cliente | Sin usuario: `/b/barberia-a` o `/b/barberia-b` | Ver puntos, premios y precios con su teléfono |
| Barbero | `barber-a@example.test`, `barber-b@example.test` | Caja, clientes y actividad |
| Dueño | `owner-a@example.test`, `owner-b@example.test` | Lo anterior, más correcciones, ajustes, equipo y tarjeta QR |
| Administrador | `platform-admin@example.test` | Crear, pausar y archivar barberías, y entrar como soporte |

Teléfonos de ejemplo en Barbería A: `11 5555-0101` (Lucas), `11 5555-0102` (Martina) y `11 5555-0103` (Joaquín). Lucas también está en Barbería B, con otro saldo.

### Qué está simulado

- **Ingreso:** se elige un usuario de prueba; el enlace por email todavía no existe.
- **Invitaciones:** el link aparece en pantalla y nadie recibe un email.
- **Control antirrobots:** tras varias búsquedas fallidas aparece un botón "Soy una persona" en lugar de Turnstile.
- **QR:** apunta a `https://club.example.com`. No imprimas la tarjeta hasta definir `VITE_APP_BASE_URL`.
- **Servidor:** `apps/local-api` ejecuta las migraciones de `supabase/` en un Postgres embebido (PGlite), con los mismos permisos y RLS. Los datos quedan en `.local/`. Para pasar a Supabase se reemplaza `apps/web/src/lib/backend.ts`; falta probarlo en un proyecto real.

### Decisiones tomadas donde la especificación dejaba dudas

- Corte repetido: se bloquea por 120 minutos; el dueño puede forzarlo con un motivo.
- El referido suma en el primer corte del amigo, una sola vez. Los puntos no vencen.
- Anular un corte descuenta sus puntos y permite registrar otro enseguida.
- El dueño puede pausar y reactivar su barbería, pero no levantar una pausa puesta por la plataforma. Solo el administrador archiva.
- Soporte ve actividad sin nombres, ajustes y equipo; no ve la caja ni la lista de clientes.
- `+54 11…` y `+54 9 11…` se tratan como el mismo celular.

### Qué falta

Para publicar: opciones, costos y pasos en `docs/09-publicacion-y-mantenimiento.md`.

CI para las pruebas Playwright, auditorías de accesibilidad y rendimiento, Turnstile, emails, Edge Functions, cabeceras de seguridad y despliegue. La auditoría se guarda, pero no tiene pantalla. El bloqueo ante dos cajas simultáneas está escrito, pero PGlite atiende de a un pedido: hay que probarlo en Supabase. Las tareas de OpenSpec siguen sin marcar.

## Continuar el desarrollo con OpenSpec

1. Requisitos: Node 22.18 o superior, pnpm, Docker (para Supabase local) y Git.
2. Instalá OpenSpec: `npm install -g @fission-ai/openspec`
3. Abrí esta carpeta con tu agente de código (por ejemplo Claude Code) y leé `CLAUDE.md` y `docs/00-LEEME.md`.
4. Revisá el estado: `openspec list` y `openspec validate --all --strict`.
5. Pedile al agente que aplique el primer cambio: `/openspec-apply-change bootstrap-project` (los skills de OpenSpec están en `.agents/skills/`).
6. Seguí el orden de la tabla de abajo. Al terminar cada cambio: pruebas en verde y `openspec archive <cambio>`.

## Cambios en orden

| # | Cambio | Qué entrega | Doc de apoyo |
|---|--------|-------------|--------------|
| 1 | `bootstrap-project` | Repositorio, herramientas, CI básico, seed | 02, 08 |
| 2 | `add-data-model-and-access-control` | Tablas, RLS, libro de puntos, auditoría | 02, 04 |
| 3 | `add-points-operations` | Alta, corte, referidos, canje, correcciones | 01, 04 |
| 4 | `add-public-points-lookup` | Consulta pública por teléfono con límites | 04 |
| 5 | `add-customer-view` | Pantalla del cliente y privacidad | 03 |
| 6 | `add-staff-panel` | Login, caja, clientes, ajustes | 03, 05 |
| 7 | `add-printable-card` | Tarjeta A5/A6 con QR | 03 |
| 8 | `add-team-and-onboarding` | Equipo, alta de barberías, admin | 05 |
| 9 | `deploy-and-pilot` | Despliegue, respaldos, piloto | 04, 06 |

## Reglas importantes para el agente

- Las pruebas del documento 06 son la definición de terminado.
- Preguntar antes de crear cuentas, gastar dinero, tocar producción o enviar mensajes o emails a personas reales.
- Los textos legales y de privacidad son borradores: los debe revisar un profesional (Ley 25.326, Argentina).
- No guardar teléfonos ni nombres en logs.

## Estructura

- `apps/web/` interfaz y `apps/local-api/` servidor solo para uso local
- `packages/shared/` reglas, validaciones y errores compartidos
- `supabase/` migraciones, datos de ejemplo y pruebas pgTAP; `tests/` pruebas con Vitest
- `openspec/changes/` cambios por implementar (propuesta, diseño, specs, tareas)
- `openspec/specs/` especificaciones vigentes (se llenan al archivar)
- `docs/` documentación de producto, arquitectura, UX, seguridad, pruebas y roadmap
- `docs/reference/referencia-prototipo.html` prototipo funcional que sirve de referencia visual y de comportamiento
- `.claude/skills/` skills del proyecto: `barber-club-manual` (perfiles y flujos) y `barber-club-ux-movil` (diseño para celular)
- `.agents/skills/` skills de OpenSpec
