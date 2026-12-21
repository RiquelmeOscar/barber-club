# CLAUDE.md: Barber Club

Sistema de fidelización por puntos para barberías (multi-barbería). La especificación completa está en `docs/`. Leé `docs/00-LEEME.md` primero.

## Stack

Vite + React + TypeScript (`apps/web`), Supabase (Postgres, Auth, RLS, Edge Functions) en `supabase/`, pruebas con Vitest, pgTAP y Playwright. pnpm y Node 22.18 o superior (la API local ejecuta TypeScript sin compilar).

## Comandos

```bash
pnpm install
supabase start                  # base local (requiere Docker)
supabase db reset               # aplica migraciones y seed
pnpm dev                        # frontend en local
pnpm typecheck && pnpm lint
pnpm test                       # unitarias
supabase test db                # pgTAP (RLS y funciones)
pnpm e2e                        # Playwright
pnpm build
```

Modo local actual, sin Docker ni Supabase (ver `README.md`): `pnpm dev` levanta la web y `apps/local-api` (PGlite con las mismas migraciones), `pnpm db:reset` recrea los datos de ejemplo y `pnpm test` incluye las pruebas pgTAP. Los comandos `supabase` todavía no están configurados. `pnpm e2e` corre Playwright sobre la demo (base en el navegador).

## Reglas del proyecto

1. **Idioma:** la interfaz está en español rioplatense (voseo: "Escaneá", "Pedile", "Poné"). El código, los nombres y los comentarios van en inglés.
2. **Seguridad primero:** toda tabla lleva RLS. El rol `anon` no accede a tablas. Las escrituras de negocio pasan por funciones transaccionales, nunca por `insert` directo desde el cliente.
3. **El libro es inmutable:** `point_events` no se actualiza ni se borra. Los errores se corrigen con `void`.
4. **Idempotencia:** cada acción de escritura lleva una `idempotency_key` (UUID) generada por intento.
5. **Teléfonos:** siempre E.164 con `libphonenumber-js` (país por defecto AR). Nunca guardar ni comparar teléfonos sin normalizar.
6. **Validación:** el servidor manda. Los esquemas `zod` son compartidos entre frontend y funciones.
7. **Privacidad:** sin datos personales en logs, errores ni analítica. No pedir más datos que nombre de pila y teléfono.
8. **Secretos:** nunca en el repo ni en el bundle. `SUPABASE_SERVICE_ROLE_KEY` solo en funciones y CI. Mantener `.env.example` actualizado.
9. **Interfaz:** mobile first, controles de 44 px o más, tema claro y oscuro con variables CSS, contraste AA, estados de carga, vacío y error en toda pantalla.
10. **Render seguro:** los datos de usuarios se muestran como texto. Nada de `dangerouslySetInnerHTML` con ellos.
11. **Migraciones:** solo con la CLI de Supabase, versionadas. Cada migración nueva trae su prueba pgTAP.
12. **Pruebas primero:** escribir las pruebas de la fase antes del código. Un PR con pruebas en rojo no se mezcla.

## Pide confirmación antes de

Crear cuentas o proyectos externos, gastar dinero, tocar producción, enviar emails o mensajes a personas reales, borrar datos, cambiar reglas de negocio de `docs/01`.

## Estructura

```
apps/web/src/{routes,lib,styles}
supabase/{migrations,functions,tests,seed.sql}
e2e/
docs/                 especificación y referencia
```

## Referencias

- Roles, permisos y flujos actuales: skill `barber-club-manual`
- Cambios de interfaz (primero el celular): skill `barber-club-ux-movil`
- Reglas de negocio: `docs/01-producto-y-reglas.md`
- Datos, RLS y funciones: `docs/02-arquitectura-y-datos.md`
- Diseño y tarjeta: `docs/03-ux-pantallas-y-tarjeta.md`
- Validaciones y seguridad: `docs/04-validaciones-y-seguridad.md`
- Pruebas: `docs/06-plan-de-pruebas.md`
- Plan por fases: `docs/08-prompt-agente-de-codigo.md`
